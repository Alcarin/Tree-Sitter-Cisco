#include "tree_sitter/parser.h"
#include <stdbool.h>
#include <stdint.h>
#include <stdlib.h>

#define MAX_INDENT_LEVELS 64

enum TokenType {
  INDENT,
  DEDENT,
  NEWLINE,
  BANNER_DELIMITER,
  BANNER_BODY,
  ERROR_SENTINEL,
};

typedef struct {
  uint16_t indent_stack[MAX_INDENT_LEVELS];
  uint8_t indent_count;
  uint8_t pending_dedents;
  bool in_banner;
  bool banner_is_caret_c;
  bool eof_newline_emitted;
  int32_t banner_delimiter;
} Scanner;

static inline void advance(TSLexer *lexer) {
  lexer->advance(lexer, false);
}

static inline void skip(TSLexer *lexer) {
  lexer->advance(lexer, true);
}

static inline bool is_eol(int32_t c) {
  return c == '\n' || c == '\r' || c == 0;
}

static void reset_scanner(Scanner *s) {
  s->indent_stack[0] = 0;
  s->indent_count = 1;
  s->pending_dedents = 0;
  s->in_banner = false;
  s->banner_is_caret_c = false;
  s->eof_newline_emitted = false;
  s->banner_delimiter = 0;
}

void *tree_sitter_cisco_external_scanner_create(void) {
  Scanner *s = (Scanner *)calloc(1, sizeof(Scanner));
  if (s != NULL) {
    reset_scanner(s);
  }
  return s;
}

void tree_sitter_cisco_external_scanner_destroy(void *payload) {
  free(payload);
}

unsigned tree_sitter_cisco_external_scanner_serialize(void *payload,
                                                      char *buffer) {
  Scanner *s = (Scanner *)payload;
  unsigned pos = 0;

  buffer[pos++] = (char)s->indent_count;
  buffer[pos++] = (char)s->pending_dedents;

  uint8_t flags = 0;
  if (s->in_banner) flags |= 0x01;
  if (s->banner_is_caret_c) flags |= 0x02;
  if (s->eof_newline_emitted) flags |= 0x04;
  buffer[pos++] = (char)flags;

  uint32_t bd = (uint32_t)s->banner_delimiter;
  buffer[pos++] = (char)(bd & 0xFF);
  buffer[pos++] = (char)((bd >> 8) & 0xFF);
  buffer[pos++] = (char)((bd >> 16) & 0xFF);
  buffer[pos++] = (char)((bd >> 24) & 0xFF);

  for (uint8_t i = 0;
       i < s->indent_count && pos + 1 < TREE_SITTER_SERIALIZATION_BUFFER_SIZE;
       i++) {
    buffer[pos++] = (char)(s->indent_stack[i] & 0xFF);
    buffer[pos++] = (char)((s->indent_stack[i] >> 8) & 0xFF);
  }

  return pos;
}

void tree_sitter_cisco_external_scanner_deserialize(void *payload,
                                                    const char *buffer,
                                                    unsigned length) {
  Scanner *s = (Scanner *)payload;
  reset_scanner(s);

  if (length < 7) {
    return;
  }

  unsigned pos = 0;
  uint8_t indent_count = (uint8_t)(unsigned char)buffer[pos++];
  s->pending_dedents = (uint8_t)(unsigned char)buffer[pos++];

  uint8_t flags = (uint8_t)(unsigned char)buffer[pos++];
  s->in_banner = (flags & 0x01) != 0;
  s->banner_is_caret_c = (flags & 0x02) != 0;
  s->eof_newline_emitted = (flags & 0x04) != 0;

  uint32_t bd = 0;
  bd |= (uint32_t)(unsigned char)buffer[pos++];
  bd |= (uint32_t)(unsigned char)buffer[pos++] << 8;
  bd |= (uint32_t)(unsigned char)buffer[pos++] << 16;
  bd |= (uint32_t)(unsigned char)buffer[pos++] << 24;
  s->banner_delimiter = (int32_t)bd;

  if (indent_count == 0 || indent_count > MAX_INDENT_LEVELS) {
    indent_count = 1;
  }
  s->indent_count = indent_count;

  for (uint8_t i = 0; i < s->indent_count && pos + 1 < length; i++) {
    uint16_t lo = (uint16_t)(unsigned char)buffer[pos++];
    uint16_t hi = (uint16_t)(unsigned char)buffer[pos++];
    s->indent_stack[i] = (uint16_t)(lo | (hi << 8));
  }
}

static bool scan_banner(Scanner *s, TSLexer *lexer, const bool *valid_symbols) {
  if (!s->in_banner) {
    if (!valid_symbols[BANNER_DELIMITER]) {
      return false;
    }

    while (lexer->lookahead == ' ' || lexer->lookahead == '\t') {
      skip(lexer);
    }

    if (lexer->eof(lexer) || is_eol(lexer->lookahead)) {
      return false;
    }

    int32_t delim = lexer->lookahead;
    bool is_caret_c = false;
    advance(lexer);

    if (delim == '^' && (lexer->lookahead == 'C' || lexer->lookahead == 'c')) {
      advance(lexer);
      is_caret_c = true;
    }

    /* Mark the end of the opening delimiter token before peeking ahead */
    lexer->mark_end(lexer);

    /* Verify a matching closing delimiter followed by optional horizontal
     * whitespace and newline/EOF exists within a bounded lookahead.
     * If not (e.g. ASA single-line `banner exec ^C` or un-delimited banner),
     * return false so the grammar falls back to single-line `free_text`. */
    bool has_closing = false;
    size_t scanned = 0;
    const size_t MAX_PEEK = 65536;

    while (!lexer->eof(lexer) && scanned < MAX_PEEK) {
      if (is_caret_c) {
        if (lexer->lookahead == '^') {
          advance(lexer);
          scanned++;
          if (lexer->lookahead == 'C' || lexer->lookahead == 'c') {
            advance(lexer);
            scanned++;
            while (lexer->lookahead == ' ' || lexer->lookahead == '\t') {
              advance(lexer);
              scanned++;
            }
            if (lexer->eof(lexer) || lexer->lookahead == '\n' || lexer->lookahead == '\r') {
              has_closing = true;
              break;
            }
          }
        } else {
          advance(lexer);
          scanned++;
        }
      } else {
        if (lexer->lookahead == delim) {
          advance(lexer);
          scanned++;
          while (lexer->lookahead == ' ' || lexer->lookahead == '\t') {
            advance(lexer);
            scanned++;
          }
          if (lexer->eof(lexer) || lexer->lookahead == '\n' || lexer->lookahead == '\r') {
            has_closing = true;
            break;
          }
        } else {
          advance(lexer);
          scanned++;
        }
      }
    }

    if (!has_closing) {
      return false;
    }

    s->banner_is_caret_c = is_caret_c;
    s->banner_delimiter = is_caret_c ? '^' : delim;
    s->in_banner = true;
    lexer->result_symbol = BANNER_DELIMITER;
    return true;
  }

  /* Inside banner: check closing delimiter first */
  bool consumed_caret = false;
  if (valid_symbols[BANNER_DELIMITER] && !lexer->eof(lexer)) {
    if (s->banner_is_caret_c) {
      if (lexer->lookahead == '^') {
        advance(lexer);
        if (lexer->lookahead == 'C' || lexer->lookahead == 'c') {
          advance(lexer);
          lexer->mark_end(lexer);
          s->in_banner = false;
          s->banner_is_caret_c = false;
          s->banner_delimiter = 0;
          lexer->result_symbol = BANNER_DELIMITER;
          return true;
        }
        /* Standalone '^' at start of banner body: continue into BANNER_BODY */
        consumed_caret = true;
      }
    } else if (lexer->lookahead == s->banner_delimiter) {
      advance(lexer);
      lexer->mark_end(lexer);
      s->in_banner = false;
      s->banner_delimiter = 0;
      lexer->result_symbol = BANNER_DELIMITER;
      return true;
    }
  }

  if (valid_symbols[BANNER_BODY]) {
    bool found_content = consumed_caret;
    if (consumed_caret) {
      lexer->mark_end(lexer);
    }

    while (!lexer->eof(lexer)) {
      if (s->banner_is_caret_c) {
        if (lexer->lookahead == '^') {
          lexer->mark_end(lexer);
          advance(lexer);
          if (lexer->lookahead == 'C' || lexer->lookahead == 'c') {
            break;
          }
          found_content = true;
          lexer->mark_end(lexer);
        } else {
          advance(lexer);
          found_content = true;
          lexer->mark_end(lexer);
        }
      } else {
        if (lexer->lookahead == s->banner_delimiter) {
          break;
        }
        advance(lexer);
        found_content = true;
        lexer->mark_end(lexer);
      }
    }

    if (found_content) {
      lexer->result_symbol = BANNER_BODY;
      return true;
    }
  }

  return false;
}

bool tree_sitter_cisco_external_scanner_scan(void *payload, TSLexer *lexer,
                                             const bool *valid_symbols) {
  Scanner *s = (Scanner *)payload;

  /* 0. Error recovery guard: never emit stateful tokens during error recovery */
  if (valid_symbols[ERROR_SENTINEL]) {
    return false;
  }

  /* 1. Queued DEDENTs (zero-width) */
  if (s->pending_dedents > 0 && valid_symbols[DEDENT]) {
    s->pending_dedents--;
    lexer->mark_end(lexer);
    lexer->result_symbol = DEDENT;
    return true;
  }

  /* 2. Banner state (must run before NEWLINE and INDENT/DEDENT) */
  if (s->in_banner || valid_symbols[BANNER_DELIMITER]) {
    if (scan_banner(s, lexer, valid_symbols)) {
      return true;
    }
  }

  /* 3. Explicit NEWLINE (skip trailing spaces/tabs mid-line) */
  if (valid_symbols[NEWLINE]) {
    if (lexer->get_column(lexer) > 0) {
      while (lexer->lookahead == ' ' || lexer->lookahead == '\t') {
        skip(lexer);
      }
    }
    if (lexer->lookahead == '\n' || lexer->lookahead == '\r') {
      if (lexer->lookahead == '\r') {
        advance(lexer);
      }
      if (lexer->lookahead == '\n') {
        advance(lexer);
      }
      lexer->mark_end(lexer);
      lexer->result_symbol = NEWLINE;
      return true;
    }
    if (lexer->eof(lexer) && lexer->get_column(lexer) > 0 &&
        !s->eof_newline_emitted) {
      s->eof_newline_emitted = true;
      lexer->mark_end(lexer);
      lexer->result_symbol = NEWLINE;
      return true;
    }
  }

  /* 4. EOF handling: flush pending DEDENTs */
  if (lexer->eof(lexer)) {
    if (valid_symbols[DEDENT] && s->indent_count > 1) {
      s->indent_count--;
      lexer->mark_end(lexer);
      lexer->result_symbol = DEDENT;
      return true;
    }
    return false;
  }

  /* 5. Indentation at Beginning Of Line (BOL) */
  if (lexer->get_column(lexer) == 0 &&
      (valid_symbols[INDENT] || valid_symbols[DEDENT] ||
       valid_symbols[NEWLINE])) {
    lexer->mark_end(lexer);

    uint16_t col = 0;
    while (lexer->lookahead == ' ' || lexer->lookahead == '\t') {
      if (lexer->lookahead == '\t') {
        col = (uint16_t)((col / 8 + 1) * 8);
      } else {
        col++;
      }
      advance(lexer);
    }

    /* Blank lines: consume newline without affecting indentation */
    if (lexer->lookahead == '\n' || lexer->lookahead == '\r') {
      if (valid_symbols[NEWLINE]) {
        if (lexer->lookahead == '\r') {
          advance(lexer);
        }
        if (lexer->lookahead == '\n') {
          advance(lexer);
        }
        lexer->mark_end(lexer);
        lexer->result_symbol = NEWLINE;
        return true;
      }
      return false;
    }

    if (lexer->eof(lexer)) {
      if (valid_symbols[DEDENT] && s->indent_count > 1) {
        s->indent_count--;
        lexer->result_symbol = DEDENT;
        return true;
      }
      return false;
    }

    uint16_t top = s->indent_stack[s->indent_count - 1];

    if (col > top && valid_symbols[INDENT]) {
      if (s->indent_count < MAX_INDENT_LEVELS) {
        s->indent_stack[s->indent_count++] = col;
      }
      lexer->result_symbol = INDENT;
      return true;
    }

    if (col < top && valid_symbols[DEDENT]) {
      uint8_t pops = 0;
      while (s->indent_count > 1 &&
             s->indent_stack[s->indent_count - 1] > col) {
        s->indent_count--;
        pops++;
      }
      if (pops > 0) {
        if (pops > 1) {
          s->pending_dedents = (uint8_t)(pops - 1);
        }
        lexer->result_symbol = DEDENT;
        return true;
      }
    }
  }

  return false;
}

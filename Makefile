LANGUAGE_NAME := tree-sitter-cisco

# Controlla se siamo su Windows o Unix
ifeq ($(OS),Windows_NT)
	EXT := .dll
	RM := del /Q
else
	EXT := .so
	RM := rm -f
endif

# Directory sorgenti
SRC_DIR := src

# File sorgenti
SOURCES := $(SRC_DIR)/parser.c $(SRC_DIR)/scanner.c

# Include tree-sitter headers
INCLUDES := -I$(SRC_DIR)

# Opzioni compilatore
CFLAGS := -std=c99 -fPIC -O3 $(INCLUDES)

# Target principale
all: $(LANGUAGE_NAME)$(EXT)

$(LANGUAGE_NAME)$(EXT): $(SOURCES)
	$(CC) $(CFLAGS) -shared $^ -o $@

# Pulizia
clean:
	$(RM) $(LANGUAGE_NAME)$(EXT)

.PHONY: all clean

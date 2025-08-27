OUTPUT_DIR := build
FILE_METADATA_SERVICE := $(OUTPUT_DIR)/file-metadata-service.exe
CLEANUP_SERVICE := $(OUTPUT_DIR)/cleanup-service.exe

.PHONY: build
build:
	@if [ ! -d $(OUTPUT_DIR) ]; then mkdir -p $(OUTPUT_DIR); fi

	@echo "build starting"
	go build -o $(FILE_METADATA_SERVICE) service/file-metadata-service/cmd/main.go
	go build -o $(CLEANUP_SERVICE) service/cleanup-service/cmd/main.go
	@echo "build complete"


.PHONY: run
run:
	make build

	@echo "starting file-metadata-service..."
	@$(FILE_METADATA_SERVICE) &
	@echo "starting cleanup-service..."
	@$(CLEANUP_SERVICE)


.PHONY: clean
clean:
	@if [ -d $(OUTPUT_DIR) ]; then rm -rf $(OUTPUT_DIR)/*; fi







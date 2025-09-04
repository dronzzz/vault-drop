-- +goose Up

ALTER TABLE files ADD COLUMN part_size BIGINT;
ALTER TABLE files ADD COLUMN part_count BIGINT;
ALTER TABLE files ADD COLUMN upload_Id TEXT;

-- +goose Down

ALTER TABLE files DROP COLUMN part_size;
ALTER TABLE files DROP COLUMN part_count;
ALTER TABLE files DROP COLUMN upload_Id;

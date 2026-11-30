-- OpenFolio Open-Source Relational Schema (MySQL 8.0+ Compatible)
-- Use this schema when self-hosting OpenFolio with a MySQL server.

CREATE DATABASE IF NOT EXISTS openfolio CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE openfolio;

CREATE TABLE IF NOT EXISTS documents (
  id CHAR(36) PRIMARY KEY,
  title VARCHAR(255) NOT NULL,
  author VARCHAR(255) NOT NULL DEFAULT 'Unknown Author',
  category VARCHAR(64) NOT NULL DEFAULT 'Uploaded',
  description TEXT NOT NULL,
  filename VARCHAR(255) NOT NULL,
  file_size BIGINT NOT NULL DEFAULT 0,
  page_count INT NOT NULL DEFAULT 1,
  source_type ENUM('uploaded', 'library', 'url') NOT NULL DEFAULT 'uploaded',
  source_url VARCHAR(1024) NULL,
  is_starred TINYINT(1) NOT NULL DEFAULT 0,
  last_page INT NOT NULL DEFAULT 1,
  zoom_level DECIMAL(4,2) NOT NULL DEFAULT 1.15,
  reader_font_size INT NOT NULL DEFAULT 17,
  view_mode ENUM('pdf', 'text') NOT NULL DEFAULT 'pdf',
  ai_summary JSON NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_documents_category (category),
  INDEX idx_documents_starred (is_starred)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS bookmarks (
  id CHAR(36) PRIMARY KEY,
  document_id CHAR(36) NOT NULL,
  page_number INT NOT NULL,
  label VARCHAR(255) NOT NULL,
  note TEXT NOT NULL,
  color ENUM('indigo', 'amber', 'emerald', 'rose') NOT NULL DEFAULT 'indigo',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_bookmarks_document
    FOREIGN KEY (document_id) REFERENCES documents(id)
    ON DELETE CASCADE,
  INDEX idx_bookmarks_doc_page (document_id, page_number)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS ai_messages (
  id CHAR(36) PRIMARY KEY,
  document_id CHAR(36) NOT NULL,
  role ENUM('user', 'assistant') NOT NULL,
  content TEXT NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_ai_messages_document
    FOREIGN KEY (document_id) REFERENCES documents(id)
    ON DELETE CASCADE,
  INDEX idx_ai_messages_doc (document_id, created_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS highlights (
  id CHAR(36) PRIMARY KEY,
  document_id CHAR(36) NOT NULL,
  page_number INT NOT NULL,
  selected_text TEXT NOT NULL,
  color VARCHAR(16) NOT NULL DEFAULT '#FDE047',
  style_type ENUM('highlight', 'text') NOT NULL DEFAULT 'highlight',
  rects_json JSON NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_highlights_document
    FOREIGN KEY (document_id) REFERENCES documents(id)
    ON DELETE CASCADE,
  INDEX idx_highlights_doc_page (document_id, page_number)
) ENGINE=InnoDB;

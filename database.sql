CREATE DATABASE IF NOT EXISTS pems;
USE pems;

CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password VARCHAR(100) NOT NULL,
  role ENUM('Employee','Supervisor','Property Manager','Security') NOT NULL DEFAULT 'Employee'
);

CREATE TABLE IF NOT EXISTS requests (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  department VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  items TEXT NOT NULL,
  reason TEXT NOT NULL,
  supervisorStatus VARCHAR(20) NOT NULL DEFAULT 'Pending',
  propertyManagerStatus VARCHAR(20) NOT NULL DEFAULT 'Pending',
  securityStatus VARCHAR(20) NOT NULL DEFAULT 'Pending',
  current_stage VARCHAR(30) NOT NULL DEFAULT 'Supervisor',
  status VARCHAR(50) NOT NULL DEFAULT 'Pending',
  submitted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS approvals (
  id INT AUTO_INCREMENT PRIMARY KEY,
  request_id INT NOT NULL,
  role VARCHAR(30) NOT NULL,
  status VARCHAR(20) NOT NULL,
  comment TEXT,
  approved_at DATETIME,
  FOREIGN KEY (request_id) REFERENCES requests(id) ON DELETE CASCADE
);

-- Athlete Performance Tracker Database Schema
-- Run this file to initialize the database

CREATE DATABASE IF NOT EXISTS athlete_tracker;
USE athlete_tracker;

-- Users Table
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('athlete', 'coach', 'admin') NOT NULL DEFAULT 'athlete',
  bio TEXT,
  profile_pic_url VARCHAR(500),
  is_suspended BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Token Blacklist (for logout)
CREATE TABLE IF NOT EXISTS token_blacklist (
  id INT AUTO_INCREMENT PRIMARY KEY,
  token TEXT NOT NULL,
  blacklisted_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Exercises Library
CREATE TABLE IF NOT EXISTS exercises (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  category ENUM('strength', 'cardio', 'flexibility') NOT NULL,
  muscle_group VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Workouts Table
CREATE TABLE IF NOT EXISTS workouts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  athlete_id INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  date DATE NOT NULL,
  duration_minutes INT NOT NULL CHECK (duration_minutes >= 0),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (athlete_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Exercise Logs (workout entries)
CREATE TABLE IF NOT EXISTS exercise_logs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  workout_id INT NOT NULL,
  exercise_id INT NOT NULL,
  sets INT NOT NULL CHECK (sets > 0),
  reps INT NOT NULL CHECK (reps > 0),
  weight_kg FLOAT DEFAULT 0,
  duration_secs INT DEFAULT 0,
  logged_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (workout_id) REFERENCES workouts(id) ON DELETE CASCADE,
  FOREIGN KEY (exercise_id) REFERENCES exercises(id) ON DELETE CASCADE
);

-- Performance Stats
CREATE TABLE IF NOT EXISTS stats (
  id INT AUTO_INCREMENT PRIMARY KEY,
  athlete_id INT NOT NULL,
  exercise_id INT NOT NULL,
  max_weight_kg FLOAT DEFAULT 0,
  max_reps INT DEFAULT 0,
  personal_best_date DATE,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY unique_athlete_exercise (athlete_id, exercise_id),
  FOREIGN KEY (athlete_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (exercise_id) REFERENCES exercises(id) ON DELETE CASCADE
);

-- Goals Table
CREATE TABLE IF NOT EXISTS goals (
  id INT AUTO_INCREMENT PRIMARY KEY,
  athlete_id INT NOT NULL,
  exercise_id INT,
  description TEXT NOT NULL,
  target_value FLOAT NOT NULL,
  current_value FLOAT DEFAULT 0,
  unit ENUM('kg', 'mins', 'reps') NOT NULL,
  deadline DATE NOT NULL,
  achieved BOOLEAN DEFAULT FALSE,
  achieved_at TIMESTAMP NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (athlete_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (exercise_id) REFERENCES exercises(id) ON DELETE SET NULL
);

-- Coach-Athlete Assignments
CREATE TABLE IF NOT EXISTS coach_athletes (
  id INT AUTO_INCREMENT PRIMARY KEY,
  coach_id INT NOT NULL,
  athlete_id INT NOT NULL,
  assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY unique_assignment (coach_id, athlete_id),
  FOREIGN KEY (coach_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (athlete_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Seed exercise library
INSERT IGNORE INTO exercises (name, category, muscle_group) VALUES
('Bench Press', 'strength', 'Chest'),
('Squat', 'strength', 'Legs'),
('Deadlift', 'strength', 'Back'),
('Pull Up', 'strength', 'Back'),
('Shoulder Press', 'strength', 'Shoulders'),
('Bicep Curl', 'strength', 'Arms'),
('Tricep Dip', 'strength', 'Arms'),
('Leg Press', 'strength', 'Legs'),
('Running', 'cardio', 'Full Body'),
('Cycling', 'cardio', 'Legs'),
('Jump Rope', 'cardio', 'Full Body'),
('Swimming', 'cardio', 'Full Body'),
('Yoga', 'flexibility', 'Full Body'),
('Stretching', 'flexibility', 'Full Body'),
('Pilates', 'flexibility', 'Core');

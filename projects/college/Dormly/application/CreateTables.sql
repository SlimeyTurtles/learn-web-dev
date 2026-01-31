USE csc648_db;

-- Drop child tables first to prevent foreign key constraint errors
DROP TABLE IF EXISTS Messages;
DROP TABLE IF EXISTS Listings;
DROP TABLE IF EXISTS Events;
DROP TABLE IF EXISTS Reviews;

-- Drop parent tables
DROP TABLE IF EXISTS Users;
DROP TABLE IF EXISTS Categories;

CREATE TABLE IF NOT EXISTS Categories (
	category_id INT PRIMARY KEY AUTO_INCREMENT,
    category_name VARCHAR(50) UNIQUE
);

CREATE TABLE IF NOT EXISTS Users (
	user_id INT PRIMARY KEY AUTO_INCREMENT,
    full_name VARCHAR(100), 
    email VARCHAR(100) UNIQUE,
    username VARCHAR(50) UNIQUE,
	password_hash VARCHAR(225),
    profile_pic TEXT,
    account_type ENUM('user', 'admin')    
);

CREATE TABLE IF NOT EXISTS Listings (
	listing_id INT PRIMARY KEY AUTO_INCREMENT,
    category INT,
    seller INT, 
    title VARCHAR(100),
    item_description TEXT,
    FOREIGN KEY (category) REFERENCES Categories(category_id) ON DELETE CASCADE,
    price DECIMAL(10, 2),
    image_path TEXT,
    FOREIGN KEY (seller) REFERENCES Users(user_id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_sold BOOLEAN
);

CREATE TABLE IF NOT EXISTS Messages (
	message_id INT PRIMARY KEY AUTO_INCREMENT,
    sender INT,
    receiver INT,
    item INT,
    FOREIGN KEY (sender) REFERENCES Users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (receiver) REFERENCES Users(user_id) ON DELETE CASCADE,
    FOREIGN KEY (item) REFERENCES Listings(listing_id) ON DELETE CASCADE,
	created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    content TEXT
);

CREATE TABLE IF NOT EXISTS Events (
	event_id INT PRIMARY KEY AUTO_INCREMENT,
    category INT,
    title VARCHAR(100),
    event_description TEXT,
    event_date DATETIME,
    FOREIGN KEY (category) REFERENCES Categories(category_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS Reviews (
	review_id INT PRIMARY KEY AUTO_INCREMENT,
    buyer INT,
    seller INT,
    FOREIGN KEY (buyer) REFERENCES Users(user_id) ON DELETE CASCADE,
	FOREIGN KEY (seller) REFERENCES Users(user_id) ON DELETE CASCADE,
    rating INT CHECK(rating BETWEEN 1 AND 5),
    comments TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);



CREATE TABLE vehicles (
    uid VARCHAR(50) PRIMARY KEY,
    reg_number VARCHAR(20) NOT NULL,
    owner_name VARCHAR(100),
    vehicle_type VARCHAR(50),
    color VARCHAR(30),
    stolen BOOLEAN DEFAULT FALSE
);


CREATE TABLE logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    uid VARCHAR(50),
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    location VARCHAR(100),
    FOREIGN KEY (uid) REFERENCES vehicles(uid)
);


-- TEST ENTRIES -- 

INSERT INTO vehicles (uid, reg_number, owner_name, vehicle_type, color)
VALUES ('04A3C2D5C4', 'TN99K7022', 'Kavin Raja', 'Bike', 'Blue');



INSERT INTO logs (uid, location,timestamp)
VALUES ('04A3C2D5C4', 'Back Gate',CURRENT_TIMESTAMP);

select * from logs;

truncate logs;

select * from vehicles;




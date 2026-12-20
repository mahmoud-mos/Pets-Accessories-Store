PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS Users (
    userId INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    passwordHash TEXT NOT NULL,
    phone TEXT DEFAULT '',
    role TEXT NOT NULL CHECK(role IN ('CUSTOMER', 'ADMIN')) DEFAULT 'CUSTOMER',
    deliveryAddress TEXT DEFAULT ''
);

CREATE TABLE IF NOT EXISTS PetTypes (
    petTypeId INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS Categories (
    categoryId INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT UNIQUE NOT NULL
);

CREATE TABLE IF NOT EXISTS Products (
    productId INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    description TEXT NOT NULL,
    price REAL NOT NULL,
    stock INTEGER NOT NULL DEFAULT 0,
    isCustomizable INTEGER NOT NULL DEFAULT 0,
    availableSizes TEXT DEFAULT 'Standard',
    petTypeId INTEGER NOT NULL,
    categoryId INTEGER NOT NULL,
    baseShape TEXT DEFAULT 'none',
    imageEmoji TEXT DEFAULT '🐾',
    materials TEXT DEFAULT 'Pet-safe materials',
    FOREIGN KEY (petTypeId) REFERENCES PetTypes(petTypeId),
    FOREIGN KEY (categoryId) REFERENCES Categories(categoryId)
);

CREATE TABLE IF NOT EXISTS CustomizationOptions (
    optionId INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    optionType TEXT NOT NULL,
    optionValues TEXT NOT NULL,
    extraPrice REAL NOT NULL DEFAULT 0.0
);

CREATE TABLE IF NOT EXISTS SavedDesigns (
    designId INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER NOT NULL,
    productId INTEGER NOT NULL,
    designName TEXT NOT NULL,
    selectedOptions TEXT NOT NULL,
    snapshotPath TEXT DEFAULT '',
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (userId) REFERENCES Users(userId) ON DELETE CASCADE,
    FOREIGN KEY (productId) REFERENCES Products(productId) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS CartItems (
    cartItemId INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER NOT NULL,
    productId INTEGER NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1,
    selectedOptions TEXT DEFAULT '{}',
    unitPrice REAL NOT NULL,
    previewImage TEXT DEFAULT '',
    FOREIGN KEY (userId) REFERENCES Users(userId) ON DELETE CASCADE,
    FOREIGN KEY (productId) REFERENCES Products(productId) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS Orders (
    orderId INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER NOT NULL,
    orderDate TEXT DEFAULT CURRENT_TIMESTAMP,
    status TEXT NOT NULL DEFAULT 'PENDING_PAYMENT',
    totalPrice REAL NOT NULL,
    deliveryAddress TEXT NOT NULL,
    paymentMethod TEXT NOT NULL,
    paymentStatus TEXT NOT NULL DEFAULT 'PENDING',
    trackingCode TEXT DEFAULT '',
    fulfillmentSplit TEXT DEFAULT '{}',
    FOREIGN KEY (userId) REFERENCES Users(userId)
);

CREATE TABLE IF NOT EXISTS OrderItems (
    orderItemId INTEGER PRIMARY KEY AUTOINCREMENT,
    orderId INTEGER NOT NULL,
    productId INTEGER NOT NULL,
    quantity INTEGER NOT NULL,
    customization TEXT DEFAULT '{}',
    unitPrice REAL NOT NULL,
    fulfillmentQueue TEXT NOT NULL DEFAULT 'WAREHOUSE',
    manufacturingMap TEXT DEFAULT '',
    FOREIGN KEY (orderId) REFERENCES Orders(orderId) ON DELETE CASCADE,
    FOREIGN KEY (productId) REFERENCES Products(productId)
);

CREATE TABLE IF NOT EXISTS CustomerRequests (
    requestId INTEGER PRIMARY KEY AUTOINCREMENT,
    userId INTEGER NOT NULL,
    orderId INTEGER,
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'OPEN',
    adminReply TEXT DEFAULT '',
    createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (userId) REFERENCES Users(userId),
    FOREIGN KEY (orderId) REFERENCES Orders(orderId)
);

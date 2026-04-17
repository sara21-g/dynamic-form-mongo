const mongoose = require('mongoose');

let cachedConnection = null;

async function connectToDatabase() {
    if (cachedConnection) {
        return cachedConnection;
    }

    if (!process.env.MONGODB_URI) {
        throw new Error('Please define the MONGODB_URI environment variable inside .env');
    }

    try {
        const connectionParams = {
            useNewUrlParser: true,
            useUnifiedTopology: true,
        };
        // Some mongoose versions do not need these params anymore, but it's safe to include or omit.
        // Actually since recent Mongoose, these options are deprecated and no longer needed, 
        // so we'll just connect directly.
        const db = await mongoose.connect(process.env.MONGODB_URI);
        cachedConnection = db;
        return db;
    } catch (error) {
        console.error('MongoDB connection error:', error);
        throw error;
    }
}

module.exports = connectToDatabase;

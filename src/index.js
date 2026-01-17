// ============================================
// MANUDOCS BACKEND - MAIN SERVER FILE
// ============================================

// 1. Import required modules
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const path = require('path');
require('dotenv').config();

// 2. Create Express app
const app = express();

// 3. Configure CORS
const corsOptions = {
    origin: function (origin, callback) {
        // Allow requests with no origin (like mobile apps or curl requests)
        if (!origin) return callback(null, true);

        const allowedOrigins = process.env.CORS_ORIGINS.split(',');
        if (allowedOrigins.indexOf(origin) !== -1) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept']
};

// 4. Middleware setup
app.use(cors(corsOptions));
app.use(express.json()); // Parse JSON bodies
app.use(express.urlencoded({ extended: true })); // Parse URL-encoded bodies

// 5. Serve static files from uploads folder
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// 6. Basic route - Health check
app.get('/', (req, res) => {
    res.json({
        success: true,
        message: '🚀 Manudocs Backend API is running!',
        timestamp: new Date().toISOString(),
        version: '1.0.0',
        endpoints: {
            docs: '/api-docs',
            health: '/health',
            blogs: '/api/blogs'
        }
    });
});

// 7. Health check endpoint
app.get('/health', (req, res) => {
    res.json({
        status: 'UP',
        database: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected',
        timestamp: new Date().toISOString(),
        memory: process.memoryUsage(),
        uptime: process.uptime()
    });
});

// 8. Database connection
const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI, {
            useNewUrlParser: true,
            useUnifiedTopology: true,
        });
        console.log('✅ MongoDB Connected Successfully!');

        // Log connection details
        console.log(`📊 Database: ${mongoose.connection.name}`);
        console.log(`📍 Host: ${mongoose.connection.host}`);
        console.log(`🔗 Connection State: ${mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected'}`);

    } catch (error) {
        console.error('❌ MongoDB Connection Error:', error.message);
        console.log('ℹ️  Trying to connect to local MongoDB...');

        // Fallback to local MongoDB
        try {
            await mongoose.connect('mongodb://localhost:27017/manudocs_dev', {
                useNewUrlParser: true,
                useUnifiedTopology: true,
            });
            console.log('✅ Connected to local MongoDB');
        } catch (localError) {
            console.error('❌ Local MongoDB also failed:', localError.message);
            console.log('\n⚠️  Please install MongoDB or use MongoDB Atlas');
            console.log('📖 Guide: https://www.mongodb.com/docs/manual/installation/');
        }
    }
};

// 9. Start server
const startServer = async () => {
    try {
        // Connect to database first
        await connectDB();

        // Start listening
        const PORT = process.env.PORT || 5000;
        const server = app.listen(PORT, () => {
            console.log('\n=========================================');
            console.log('🚀 MANUDOCS BACKEND SERVER STARTED');
            console.log('=========================================');
            console.log(`📍 Port: ${PORT}`);
            console.log(`🌐 Environment: ${process.env.NODE_ENV}`);
            console.log(`📁 Uploads folder: ${path.join(__dirname, '../uploads')}`);
            console.log(`🔗 Local URL: http://localhost:${PORT}`);
            console.log(`🌍 Health Check: http://localhost:${PORT}/health`);
            console.log('=========================================\n');

            // Show available network interfaces
            const os = require('os');
            const networkInterfaces = os.networkInterfaces();

            console.log('📡 Available Network URLs:');
            Object.keys(networkInterfaces).forEach((interfaceName) => {
                networkInterfaces[interfaceName].forEach((interface) => {
                    if (interface.family === 'IPv4' && !interface.internal) {
                        console.log(`   → http://${interface.address}:${PORT}`);
                    }
                });
            });
            console.log('');
        });

        // Handle server errors
        server.on('error', (error) => {
            if (error.code === 'EADDRINUSE') {
                console.error(`❌ Port ${PORT} is already in use.`);
                console.log('💡 Try:');
                console.log('   1. Change PORT in .env file');
                console.log('   2. Kill process using port:');
                console.log(`      → On Mac/Linux: lsof -ti:${PORT} | xargs kill -9`);
                console.log(`      → On Windows: netstat -ano | findstr :${PORT}`);
                process.exit(1);
            } else {
                console.error('❌ Server error:', error);
            }
        });

    } catch (error) {
        console.error('❌ Failed to start server:', error);
        process.exit(1);
    }
};

// 10. Handle uncaught exceptions
process.on('uncaughtException', (error) => {
    console.error('❌ Uncaught Exception:', error);
    console.log('🔄 Server will continue running...');
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
});

// 11. Graceful shutdown
process.on('SIGTERM', () => {
    console.log('👋 SIGTERM received. Shutting down gracefully...');
    mongoose.connection.close(() => {
        console.log('✅ MongoDB connection closed.');
        process.exit(0);
    });
});

// 12. Start the server
startServer();
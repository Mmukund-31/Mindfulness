# 🚀 MindEase Deployment Guide

## Overview
MindEase is now deployment-ready with multiple database options and platform configurations.

## 🗄️ Database Options

### 1. SQLite (Recommended for Demo/Testing)
- **Pros**: No external dependencies, easy deployment, perfect for demos
- **Cons**: Single-file database, not suitable for high traffic
- **Setup**: Set `USE_SQLITE=true` in environment variables

### 2. PostgreSQL (Production)
- **Pros**: Robust, scalable, full SQL features
- **Cons**: Requires external database service
- **Setup**: Set `DATABASE_URL` with PostgreSQL connection string

### 3. In-Memory (Fallback)
- **Pros**: Always works, no setup required
- **Cons**: Data lost on restart
- **Setup**: No environment variables needed

## 🌐 Deployment Platforms

### Vercel Deployment
1. **Connect Repository**: Link your GitHub/GitLab repo to Vercel
2. **Environment Variables**:
   ```
   NODE_ENV=production
   USE_SQLITE=true
   SESSION_SECRET=your_secure_32_char_secret
   ```
3. **Optional AI APIs**:
   ```
   GEMINI_API_KEY=your_key
   OPENAI_API_KEY=your_key
   ```
4. **Deploy**: `vercel --prod` or use Vercel dashboard

### Netlify Deployment
1. **Build Settings**:
   - Build command: `npm run build`
   - Publish directory: `dist/public`
2. **Environment Variables**: Same as Vercel
3. **Deploy**: Connect repo or drag & drop build folder

### Render Deployment
1. **Service Type**: Web Service
2. **Build Command**: `npm run build`
3. **Start Command**: `npm start`
4. **Environment Variables**: Same as above
5. **Persistent Disk**: Enable for SQLite data persistence

## 🔧 Local Development

### Quick Start
```bash
# Install dependencies
npm install

# Set up environment
cp .env.example .env
# Edit .env with your preferences

# Start development server
npm run dev
```

### Database Setup Options

#### Option 1: SQLite (Easiest)
```bash
# Set in .env
USE_SQLITE=true
SQLITE_PATH=./mindease.db

# Run app (database auto-created)
npm run dev
```

#### Option 2: PostgreSQL
```bash
# Set in .env
DATABASE_URL=postgresql://user:pass@localhost:5432/mindease

# Push schema to database
npm run db:push

# Run app
npm run dev
```

#### Option 3: Demo Mode (No Database)
```bash
# Just run without any database config
npm run dev
```

## 📦 Build Commands

- `npm run dev` - Development server
- `npm run build` - Full production build
- `npm run build:client` - Frontend only
- `npm run build:server` - Backend only
- `npm start` - Start production server
- `npm run db:push` - Update database schema

## 🔒 Security Notes

1. **Session Secret**: Generate a secure 32+ character secret
2. **API Keys**: Keep AI API keys secure and optional
3. **Database**: SQLite file should be in persistent storage for production
4. **CORS**: Configured for cross-origin requests

## 🎯 Features Included

- ✅ Mood tracking with AI insights
- ✅ Memory gallery with AI meme generation
- ✅ Multilingual chat assistant
- ✅ Breathing exercises & stress relief
- ✅ Gratitude journaling
- ✅ Wellness challenges
- ✅ Voice assistant
- ✅ Dark/light theme
- ✅ Mobile responsive design
- ✅ Offline fallbacks

## 🐛 Troubleshooting

### Database Issues
- Check environment variables are set correctly
- Ensure SQLite file has write permissions
- Verify PostgreSQL connection string format

### Build Issues
- Run `npm install` to ensure all dependencies
- Check Node.js version (18+ required)
- Clear `node_modules` and reinstall if needed

### Deployment Issues
- Verify build commands in platform settings
- Check environment variables are set in deployment platform
- Review platform-specific logs for errors

## 📱 Testing

The app includes:
- Responsive design testing
- Database fallback testing
- AI feature graceful degradation
- Cross-browser compatibility

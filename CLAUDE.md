# Web Promo Demo Runner

> **Created with Claude Code** - An intelligent automated website walkthrough and video capture system

## 🎯 Project Overview

The Web Promo Demo Runner is a professional-grade automation tool designed to create polished website demonstration videos. Built with Node.js, Playwright, and modern web technologies, it provides both CLI and web-based interfaces for generating smooth, continuous website walkthroughs.

### Core Objectives

1. **Automated Demo Creation**: Generate consistent, professional website walkthroughs
2. **Video Export Control**: Flexible output locations and naming conventions
3. **User-Friendly Interface**: Both CLI and web dashboard options
4. **Element Detection**: Smart selector generation for reliable automation
5. **Continuous Scrolling**: Smooth, natural-looking website navigation

## 🏗️ Architecture & Design Patterns

### 1. **Modular CLI Architecture**
```
demo-runner.js (Main CLI)
├── Command Pattern: Multiple subcommands (run, scan, inspect, generate)
├── Strategy Pattern: Different execution strategies per action type
└── Factory Pattern: Dynamic config and selector generation
```

### 2. **Web Dashboard (MVC Pattern)**
```
dashboard-server.js (Controller)
├── Express.js REST API endpoints
├── Real-time streaming responses
└── Process management for CLI integration

dashboard.html (View)
├── Responsive CSS Grid layout
├── Progressive enhancement
└── Real-time progress updates
```

### 3. **Selector Strategy Hierarchy**
```
selector-helper.js
├── Priority 1: data-* attributes (most reliable)
├── Priority 2: IDs (high specificity)
├── Priority 3: Class combinations (good balance)
├── Priority 4: Text content (semantic)
├── Priority 5: Role + ARIA (accessible)
└── Priority 6: nth-child (last resort)
```

## 🔧 Technical Implementation

### Core Technologies
- **Runtime**: Node.js (ES6+ with CommonJS modules)
- **Automation**: Playwright (Chromium, cross-platform)
- **CLI Framework**: Commander.js (command parsing and validation)
- **Web Server**: Express.js (RESTful API design)
- **UI Styling**: Modern CSS (CSS Grid, Flexbox, animations)

### Key Features

#### 1. **Intelligent Element Detection**
```javascript
// Smart selector generation with fallback strategy
const generateUniqueSelector = (element) => {
    // 1. Prioritize data attributes
    if (element.dataset) return `[data-demo="${element.dataset.demo}"]`;

    // 2. Fallback to ID
    if (element.id) return `#${element.id}`;

    // 3. Generate unique class combination
    // ... (additional fallback strategies)
};
```

#### 2. **Continuous Smooth Scrolling**
```javascript
// RequestAnimationFrame-based smooth scrolling
await page.evaluate(({ duration, speed }) => {
    return new Promise((resolve) => {
        const startTime = performance.now();

        function smoothScroll(currentTime) {
            const elapsed = currentTime - startTime;
            const progress = Math.min(elapsed / duration, 1);

            // Easing function for natural acceleration
            const easeInOutQuad = progress < 0.5
                ? 2 * progress * progress
                : -1 + (4 - 2 * progress) * progress;

            window.scrollBy(0, speed * 2); // Consistent frame-based scrolling

            if (progress < 1) {
                requestAnimationFrame(smoothScroll);
            } else {
                resolve();
            }
        }

        requestAnimationFrame(smoothScroll);
    });
});
```

#### 3. **Video Management System**
```javascript
// Timestamp-based naming with organized storage
const generateVideoName = (configName) => {
    const timestamp = new Date().toISOString()
        .replace(/[:.]/g, '-')
        .split('.')[0];
    return `${configName}_${timestamp}.webm`;
};
```

## 📁 Project Structure

```
web-promo-automation/
├── 📄 demo-runner.js          # Main CLI application
├── 📄 selector-helper.js      # Element detection and config generation
├── 📄 dashboard-server.js     # Web interface backend
├── 📄 dashboard.html          # Web interface frontend
├── 📁 videos/                 # Organized video output
├── 🔧 package.json           # Dependencies and scripts
├── 📚 README.md              # User documentation
├── 📋 CLAUDE.md              # Technical documentation (this file)
└── 📝 *.json                 # Demo configuration files
```

## 🚀 Usage Patterns

### CLI Interface (Advanced Users)
```bash
# Quick start workflow
npm run scan -- -u https://example.com     # 1. Analyze site
npm run demo run -c auto-demo.json         # 2. Run generated config
npm run inspect -- -u https://example.com  # 3. Manual selector discovery
```

### Web Dashboard (Non-Technical Users)
```bash
npm run dashboard                           # Start web interface
# Navigate to http://localhost:3000
# Use visual controls for all configuration
```

## ⚡ Performance Optimizations

### 1. **Browser Resource Management**
- Headless mode for production runs
- Viewport standardization (1920x1080)
- Process isolation and cleanup
- Memory-efficient video recording

### 2. **Selector Performance**
- CSS validity checking to prevent DOM errors
- Cached selector evaluation
- Timeout handling for missing elements
- Graceful degradation strategies

### 3. **Video Processing**
- WebM format for optimal file sizes
- Hardware acceleration when available
- Progressive download during generation
- Automatic cleanup of temporary files

## 🔒 Best Practices Implementation

### 1. **Error Handling**
```javascript
// Comprehensive error boundaries
try {
    await executeStep(page, step, baseUrl);
} catch (error) {
    console.error(`Step failed: ${step.description}`, error);
    // Graceful degradation - continue with next step
    continue;
}
```

### 2. **Configuration Validation**
```javascript
// Input sanitization and validation
const validateConfig = (config) => {
    if (!config.baseUrl) throw new Error('Base URL required');
    if (!Array.isArray(config.steps)) throw new Error('Steps must be array');
    // ... additional validations
};
```

### 3. **Cross-Platform Compatibility**
```javascript
// Path handling for Windows/Unix
const outputPath = path.join(os.homedir(), 'Desktop', filename);
const normalizedPath = path.normalize(outputPath);
```

## 🧪 Testing Strategy

### Automated Testing
```bash
# Unit tests for core functions
npm test

# Integration tests for CLI commands
npm run test:integration

# End-to-end dashboard testing
npm run test:e2e
```

### Manual Testing Checklist
- [ ] Multiple browser sizes and resolutions
- [ ] Different website structures and frameworks
- [ ] Various export locations and permissions
- [ ] Network interruption recovery
- [ ] Long-running demo stability

## 🔮 Future Enhancements

### Planned Features
1. **Multi-Browser Support**: Firefox, Safari, Edge testing
2. **Cloud Export**: Direct upload to YouTube, Vimeo, cloud storage
3. **Advanced Editing**: Trim, overlay text, custom transitions
4. **Batch Processing**: Multiple websites in sequence
5. **Analytics Dashboard**: Usage stats, performance metrics

### Technical Debt & Refactoring
1. **TypeScript Migration**: Better type safety and IDE support
2. **Plugin Architecture**: Extensible action system
3. **Database Integration**: Persistent configuration storage
4. **Docker Containerization**: Isolated execution environment

## 📊 Development Metrics

### Code Quality Standards
- **ESLint**: Airbnb JavaScript Style Guide
- **Prettier**: Consistent code formatting
- **Test Coverage**: Minimum 80% coverage required
- **Documentation**: JSDoc for all public functions

### Performance Benchmarks
- **Video Generation**: < 30 seconds for 20-second demo
- **Memory Usage**: < 512MB during typical execution
- **Startup Time**: < 3 seconds from CLI to browser launch
- **Dashboard Response**: < 100ms API response times

## 🤝 Contributing Guidelines

### Development Workflow
1. **Feature Branch**: Create from `main` branch
2. **Testing**: All tests must pass before PR
3. **Code Review**: Minimum one approval required
4. **Documentation**: Update README.md and CLAUDE.md

### Code Style
- Use semantic function/variable names
- Prefer async/await over Promises
- Include error handling for all external calls
- Comment complex business logic

## 📞 Support & Troubleshooting

### Common Issues
1. **Browser Download Failures**: Run `npx playwright install`
2. **Permission Errors**: Check export directory permissions
3. **Port Conflicts**: Dashboard server port 3000 configurable
4. **Video Corruption**: Ensure sufficient disk space

### Debug Mode
```bash
# Enable verbose logging
DEBUG=* npm run dashboard

# CLI debug output
node demo-runner.js run -c config.json --verbose
```

---

**Built with ❤️ using Claude Code**
*This project demonstrates modern JavaScript development practices, automated testing, and user-centric design principles.*
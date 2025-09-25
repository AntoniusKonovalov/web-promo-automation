const express = require('express');
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const app = express();
const PORT = process.env.PORT || 4000;

app.use(express.json());
app.use(express.static('.'));

// Serve the dashboard
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'dashboard.html'));
});

// API endpoint to select export path
app.post('/api/select-path', (req, res) => {
    // For Windows, provide common export locations
    const commonPaths = {
        desktop: path.join(os.homedir(), 'Desktop'),
        documents: path.join(os.homedir(), 'Documents'),
        downloads: path.join(os.homedir(), 'Downloads'),
        videos: path.join(__dirname, 'videos')
    };

    // Default to Desktop
    res.json({ path: commonPaths.desktop });
});

// API endpoint to run demo
app.post('/api/run-demo', (req, res) => {
    const { url, speed, duration, exportPath } = req.body;

    // Set response headers for streaming
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');

    // Generate config file
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').split('.')[0];
    const configName = `dashboard-demo-${timestamp}`;
    const configPath = `${configName}.json`;

    const config = {
        baseUrl: url,
        viewport: { width: 1920, height: 1080 },
        video: { size: { width: 1920, height: 1080 } },
        steps: [
            {
                action: "navigate",
                url: "/",
                description: "Navigate to homepage"
            },
            {
                action: "wait",
                value: 3000,
                description: "Wait for page to fully load"
            },
            {
                action: "scroll",
                value: { x: 0, y: 0 },
                description: "Ensure we start at the top"
            },
            {
                action: "wait",
                value: 2000,
                description: "Pause at top"
            },
            {
                action: "continuous-scroll",
                value: {
                    duration: duration,
                    speed: speed
                },
                description: `Continuous smooth scroll - ${duration/1000} seconds`
            },
            {
                action: "wait",
                value: 3000,
                description: "Pause at bottom"
            },
            {
                action: "screenshot",
                value: `${configName}-final.png`,
                description: "Take final screenshot"
            }
        ]
    };

    // Write config file
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2));

    // Send initial status
    res.write(JSON.stringify({ status: 'Generating demo configuration...', progress: 10 }) + '\n');

    // Determine output path
    let outputPath;
    if (exportPath === 'Desktop' || exportPath.includes('Desktop')) {
        outputPath = path.join(os.homedir(), 'Desktop', `${configName}.webm`);
    } else if (exportPath) {
        outputPath = path.join(exportPath, `${configName}.webm`);
    } else {
        outputPath = path.join(__dirname, 'videos', `${configName}.webm`);
    }

    // Run the demo
    const demoProcess = spawn('node', ['demo-runner.js', 'run', '-c', configPath, '-o', outputPath], {
        stdio: ['ignore', 'pipe', 'pipe'],
        shell: true,
        cwd: __dirname
    });

    let stepCount = 0;
    const totalSteps = config.steps.length;

    demoProcess.stdout.on('data', (data) => {
        const output = data.toString();
        console.log('Demo output:', output);

        // Parse progress from output
        if (output.includes('Step ')) {
            stepCount++;
            const progress = Math.min((stepCount / totalSteps) * 80, 80); // Reserve 20% for video processing
            res.write(JSON.stringify({
                status: output.trim(),
                progress: progress
            }) + '\n');
        } else if (output.includes('Demo completed successfully')) {
            res.write(JSON.stringify({
                status: 'Processing video...',
                progress: 90
            }) + '\n');
        } else if (output.includes('Video saved:')) {
            res.write(JSON.stringify({
                status: 'Demo completed successfully!',
                progress: 100,
                complete: true,
                videoPath: outputPath
            }) + '\n');
        }
    });

    demoProcess.stderr.on('data', (data) => {
        const error = data.toString();
        console.error('Demo error:', error);

        // Don't treat all stderr output as errors (some tools use stderr for logging)
        if (error.includes('error') || error.includes('Error') || error.includes('failed')) {
            res.write(JSON.stringify({
                status: `Error: ${error.substring(0, 200)}`,
                progress: 0
            }) + '\n');
        }
    });

    demoProcess.on('close', (code) => {
        // Clean up config file
        try {
            fs.unlinkSync(configPath);
        } catch (e) {
            console.warn('Could not delete config file:', e.message);
        }

        if (code === 0) {
            res.write(JSON.stringify({
                status: `✅ Video exported to: ${outputPath}`,
                progress: 100,
                complete: true,
                videoPath: outputPath
            }) + '\n');
        } else {
            const errorMessages = {
                3221225794: 'Browser initialization failed. Please run: npx playwright install',
                1: 'Configuration error or missing dependencies',
                2: 'Invalid command or file not found',
                127: 'Command not found - check Node.js installation'
            };

            const errorMsg = errorMessages[code] || `Process exited with code ${code}`;

            res.write(JSON.stringify({
                status: `❌ Demo failed: ${errorMsg}`,
                progress: 0,
                error: true,
                code: code
            }) + '\n');
        }
        res.end();
    });

    demoProcess.on('error', (error) => {
        console.error('Process error:', error);
        res.write(JSON.stringify({
            status: `❌ Failed to start demo: ${error.message}`,
            progress: 0
        }) + '\n');
        res.end();
    });
});

// API endpoint for inspector mode
app.post('/api/inspect', (req, res) => {
    const { url } = req.body;

    const inspectProcess = spawn('node', ['demo-runner.js', 'inspect', '-u', url], {
        detached: true,
        stdio: 'ignore',
        shell: true,
        cwd: __dirname
    });

    inspectProcess.unref();
    res.json({ status: 'Inspector opened' });
});

app.listen(PORT, () => {
    console.log(`🎬 Demo Runner Dashboard running at http://localhost:${PORT}`);
    console.log(`📁 Videos will be saved to your chosen export location`);
});

module.exports = app;
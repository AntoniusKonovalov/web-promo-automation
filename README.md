# Web Promo Automation

CLI-driven website demo runner with video capture using Playwright.

## Quick Start

```bash
# Generate sample config
npm run generate

# Scan your website and auto-generate demo config
npm run scan -- -u https://your-website.com

# Run a demo with video recording
node demo-runner.js run -c auto-demo.json

# Inspect mode to find selectors
npm run inspect -- -u https://your-website.com
```

## Commands

### `scan` - Smart Element Detection
Automatically scans your website and generates optimized selectors:

```bash
node demo-runner.js scan -u https://your-website.com
# Creates: selectors.json + auto-demo.json
```

**Benefits:**
- Prioritizes `data-*` attributes (most reliable)
- Falls back to IDs, classes, text content
- Identifies interactive elements automatically
- Generates ready-to-run demo configs

### `run` - Execute Demo
Runs your demo configuration with video recording:

```bash
node demo-runner.js run -c demo-config.json -o output.webm
```

**Options:**
- `-c, --config` - Demo configuration file (required)
- `-o, --output` - Output video file (default: demo-output.webm)
- `-u, --url` - Override base URL from config
- `--headless` - Run in headless mode
- `--slow-mo <ms>` - Slow down actions

### `inspect` - Interactive Selector Tool
Opens browser for manual element inspection:

```bash
node demo-runner.js inspect -u https://your-website.com
```

### `generate` - Sample Config
Creates a template configuration file:

```bash
node demo-runner.js generate -f my-demo.json
```

## Configuration Format

```json
{
  "baseUrl": "https://your-website.com",
  "viewport": { "width": 1920, "height": 1080 },
  "video": { "size": { "width": 1920, "height": 1080 } },
  "steps": [
    {
      "action": "navigate",
      "url": "/",
      "description": "Go to homepage"
    },
    {
      "action": "click",
      "selector": "[data-demo='cta-button']",
      "description": "Click CTA button",
      "options": { "waitForSelector": true },
      "delay": 2000
    }
  ]
}
```

## Supported Actions

- `navigate` - Navigate to URL
- `click` - Click element
- `type` - Type text into input
- `scroll` - Scroll page or to element
- `hover` - Hover over element
- `wait` - Wait for element or time
- `screenshot` - Take screenshot
- `expect` - Assert element exists

## Element Capture Strategy

The tool uses this priority order for selectors:

1. **Data attributes** (e.g., `[data-demo='button']`) - Most reliable
2. **IDs** (e.g., `#unique-id`) - High reliability
3. **Class combinations** (e.g., `.btn.primary`) - Good reliability
4. **Text content** (e.g., `text=Click Here`) - For buttons/links
5. **Role + name** (e.g., `[role="button"][aria-label*="Submit"]`) - Accessible
6. **nth-child** (e.g., `.parent > :nth-child(2)`) - Last resort

## Tips for Best Results

### For Website Developers:
Add `data-demo` attributes to key elements:

```html
<button data-demo="cta-button">Get Started</button>
<nav data-demo="main-nav">...</nav>
<section data-demo="pricing">...</section>
```

### For Demo Creation:
1. Use `scan` command first to auto-detect elements
2. Review and edit the generated config
3. Test with `--slow-mo 1000` for debugging
4. Use `inspect` mode to find tricky selectors

### Performance:
- Videos are recorded in WebM format (smaller files)
- Use `--headless` for faster execution
- Add delays between actions for natural flow
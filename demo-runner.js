#!/usr/bin/env node

const { program } = require('commander');
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const chalk = require('chalk');
const SelectorHelper = require('./selector-helper');

program
  .name('demo-runner')
  .description('Automated website walkthrough with video capture')
  .version('1.0.0');

program
  .command('run')
  .description('Run a demo configuration')
  .requiredOption('-c, --config <file>', 'Demo configuration file')
  .option('-o, --output <file>', 'Output video file', 'demo-output.webm')
  .option('-u, --url <url>', 'Override base URL from config')
  .option('--headless', 'Run in headless mode', false)
  .option('--slow-mo <ms>', 'Slow down actions by milliseconds', '0')
  .action(async (options) => {
    try {
      await runDemo(options);
    } catch (error) {
      console.error(chalk.red('Demo failed:'), error.message);
      process.exit(1);
    }
  });

program
  .command('inspect')
  .description('Open browser in inspect mode to help identify selectors')
  .requiredOption('-u, --url <url>', 'URL to inspect')
  .action(async (options) => {
    await inspectMode(options);
  });

program
  .command('generate')
  .description('Generate a sample demo configuration')
  .option('-f, --file <file>', 'Output file name', 'demo-config.json')
  .action((options) => {
    generateSampleConfig(options.file);
  });

program
  .command('scan')
  .description('Scan a webpage and generate selectors + demo config')
  .requiredOption('-u, --url <url>', 'URL to scan')
  .option('-s, --selectors <file>', 'Output selectors file', 'selectors.json')
  .option('-d, --demo <file>', 'Output demo config file', 'auto-demo.json')
  .action(async (options) => {
    await scanAndGenerate(options);
  });

async function runDemo(options) {
  console.log(chalk.blue('🎬 Starting demo runner...'));

  if (!fs.existsSync(options.config)) {
    throw new Error(`Config file not found: ${options.config}`);
  }

  const config = JSON.parse(fs.readFileSync(options.config, 'utf8'));
  const baseUrl = options.url || config.baseUrl;

  if (!baseUrl) {
    throw new Error('Base URL must be provided via config or --url option');
  }

  console.log(chalk.green(`📁 Config: ${options.config}`));
  console.log(chalk.green(`🌐 URL: ${baseUrl}`));
  console.log(chalk.green(`📹 Output: ${options.output}`));

  const browser = await chromium.launch({
    headless: options.headless,
    slowMo: parseInt(options.slowMo)
  });

  const context = await browser.newContext({
    recordVideo: {
      dir: path.dirname(path.resolve(options.output)),
      size: config.video?.size || { width: 1920, height: 1080 }
    },
    viewport: config.viewport || { width: 1920, height: 1080 }
  });

  const page = await context.newPage();

  try {
    console.log(chalk.yellow('🚀 Executing demo steps...'));

    for (let i = 0; i < config.steps.length; i++) {
      const step = config.steps[i];
      console.log(chalk.cyan(`  Step ${i + 1}/${config.steps.length}: ${step.description || step.action}`));

      await executeStep(page, step, baseUrl);

      if (step.delay) {
        await page.waitForTimeout(step.delay);
      }
    }

    console.log(chalk.green('✅ Demo completed successfully!'));

  } finally {
    await context.close();
    await browser.close();

    // Move the recorded video to the desired output location
    const recordedVideos = await context.pages()[0].video()?.path();
    if (recordedVideos && fs.existsSync(recordedVideos)) {
      fs.renameSync(recordedVideos, options.output);
      console.log(chalk.green(`📹 Video saved: ${options.output}`));
    }
  }
}

async function executeStep(page, step, baseUrl) {
  const { action, selector, value, url, text, options = {} } = step;

  switch (action) {
    case 'navigate':
      const targetUrl = url.startsWith('http') ? url : `${baseUrl}${url}`;
      await page.goto(targetUrl);
      break;

    case 'click':
      if (options.waitForSelector) {
        await page.waitForSelector(selector, { timeout: 10000 });
      }
      await page.click(selector);
      break;

    case 'type':
      await page.fill(selector, value);
      break;

    case 'scroll':
      if (selector) {
        await page.locator(selector).scrollIntoView();
      } else {
        await page.evaluate(({ x = 0, y = 500 }) => {
          window.scrollBy(x, y);
        }, { x: value?.x, y: value?.y });
      }
      break;

    case 'wait':
      if (selector) {
        await page.waitForSelector(selector, { timeout: 30000 });
      } else if (value) {
        await page.waitForTimeout(value);
      }
      break;

    case 'hover':
      await page.hover(selector);
      break;

    case 'screenshot':
      const filename = value || `screenshot-${Date.now()}.png`;
      await page.screenshot({ path: filename, fullPage: options.fullPage });
      console.log(chalk.green(`  📸 Screenshot saved: ${filename}`));
      break;

    case 'expect':
      if (text) {
        await page.waitForSelector(`text=${text}`, { timeout: 10000 });
      } else if (selector) {
        await page.waitForSelector(selector, { timeout: 10000 });
      }
      break;

    default:
      console.warn(chalk.yellow(`  ⚠️ Unknown action: ${action}`));
  }
}

async function inspectMode(options) {
  console.log(chalk.blue('🔍 Opening inspect mode...'));
  console.log(chalk.yellow('Use browser dev tools to inspect elements and copy selectors'));
  console.log(chalk.yellow('Press Ctrl+C to exit'));

  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  await page.goto(options.url);

  // Keep the browser open until manual exit
  process.on('SIGINT', async () => {
    await browser.close();
    console.log(chalk.green('\n👋 Inspect mode closed'));
    process.exit(0);
  });
}

function generateSampleConfig(filename) {
  const sampleConfig = {
    "baseUrl": "https://your-website.com",
    "viewport": {
      "width": 1920,
      "height": 1080
    },
    "video": {
      "size": {
        "width": 1920,
        "height": 1080
      }
    },
    "steps": [
      {
        "action": "navigate",
        "url": "/",
        "description": "Navigate to homepage"
      },
      {
        "action": "wait",
        "value": 2000,
        "description": "Wait for page to load"
      },
      {
        "action": "scroll",
        "value": { "y": 500 },
        "description": "Scroll down to show content",
        "delay": 1000
      },
      {
        "action": "click",
        "selector": "[data-demo='cta-button']",
        "description": "Click main CTA button",
        "options": { "waitForSelector": true },
        "delay": 2000
      },
      {
        "action": "expect",
        "selector": "[data-demo='success-message']",
        "description": "Verify success message appears"
      },
      {
        "action": "screenshot",
        "value": "final-state.png",
        "description": "Take final screenshot"
      }
    ]
  };

  fs.writeFileSync(filename, JSON.stringify(sampleConfig, null, 2));
  console.log(chalk.green(`✅ Sample config generated: ${filename}`));
  console.log(chalk.yellow('💡 Edit the config file and run: node demo-runner.js run -c ' + filename));
}

async function scanAndGenerate(options) {
  console.log(chalk.blue('🔍 Scanning webpage for elements...'));

  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 }
  });
  const page = await context.newPage();

  try {
    await page.goto(options.url);
    await page.waitForLoadState('networkidle');

    const elements = await SelectorHelper.scanPage(page, options.selectors);
    const demoConfig = SelectorHelper.generateDemoConfig(elements, options.url, options.demo);

    console.log(chalk.green('✅ Scan completed!'));
    console.log(chalk.yellow(`💡 Review and edit ${options.demo} then run:`));
    console.log(chalk.white(`   node demo-runner.js run -c ${options.demo}`));

  } finally {
    await browser.close();
  }
}

if (require.main === module) {
  program.parse();
}

module.exports = { runDemo, executeStep, scanAndGenerate };
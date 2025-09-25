const fs = require('fs');
const chalk = require('chalk');

class SelectorHelper {
  static generateSelectors(page) {
    return page.evaluate(() => {
      const elements = [];
      const visited = new Set();

      function generateUniqueSelector(element) {
        // Try data attributes first (most reliable)
        const dataAttrs = [...element.attributes].filter(attr =>
          attr.name.startsWith('data-')
        );

        for (const attr of dataAttrs) {
          const selector = `[${attr.name}="${attr.value}"]`;
          if (document.querySelectorAll(selector).length === 1) {
            return { selector, priority: 1, type: 'data-attribute' };
          }
        }

        // Try ID (high priority)
        if (element.id) {
          return { selector: `#${element.id}`, priority: 2, type: 'id' };
        }

        // Try unique class combinations
        if (element.className) {
          const classes = element.className.split(' ')
            .filter(c => c.trim())
            .filter(c => /^[a-zA-Z][a-zA-Z0-9_-]*$/.test(c)); // Only valid CSS class names

          for (let i = 1; i <= classes.length; i++) {
            try {
              const classSelector = '.' + classes.slice(0, i).join('.');
              if (document.querySelectorAll(classSelector).length === 1) {
                return { selector: classSelector, priority: 3, type: 'class' };
              }
            } catch (e) {
              // Skip invalid selectors
              continue;
            }
          }
        }

        // Try text content (for buttons, links)
        if (element.textContent && element.textContent.trim()) {
          const text = element.textContent.trim();
          if (text.length < 50) { // Avoid long text
            const textSelector = `text=${text}`;
            return { selector: textSelector, priority: 4, type: 'text' };
          }
        }

        // Try role + name combination
        const role = element.getAttribute('role') || this.getImplicitRole(element);
        const name = element.getAttribute('aria-label') ||
                    element.getAttribute('aria-labelledby') ||
                    element.textContent?.trim();

        if (role && name && name.length < 30) {
          return {
            selector: `[role="${role}"][aria-label*="${name}"]`,
            priority: 5,
            type: 'role-name'
          };
        }

        // Try nth-child as last resort
        const parent = element.parentElement;
        if (parent) {
          const siblings = [...parent.children];
          const index = siblings.indexOf(element) + 1;
          const parentSelector = this.generateSimpleSelector(parent);
          if (parentSelector) {
            return {
              selector: `${parentSelector} > :nth-child(${index})`,
              priority: 6,
              type: 'nth-child'
            };
          }
        }

        return null;
      }

      function generateSimpleSelector(element) {
        if (element.id) return `#${element.id}`;
        if (element.className) {
          const firstClass = element.className.split(' ')
            .filter(c => c.trim())
            .find(c => /^[a-zA-Z][a-zA-Z0-9_-]*$/.test(c));
          if (firstClass) return `.${firstClass}`;
        }
        return element.tagName.toLowerCase();
      }

      function getImplicitRole(element) {
        const tagRoleMap = {
          'button': 'button',
          'a': 'link',
          'input': 'textbox',
          'textarea': 'textbox',
          'select': 'combobox',
          'nav': 'navigation',
          'main': 'main',
          'header': 'banner',
          'footer': 'contentinfo'
        };
        return tagRoleMap[element.tagName.toLowerCase()];
      }

      // Find interactive elements
      const interactiveSelectors = [
        'button', 'a[href]', 'input', 'textarea', 'select',
        '[onclick]', '[role="button"]', '[tabindex="0"]',
        '.btn', '.button', '.link', '.cta'
      ];

      interactiveSelectors.forEach(selector => {
        document.querySelectorAll(selector).forEach(element => {
          if (visited.has(element)) return;
          visited.add(element);

          const rect = element.getBoundingClientRect();
          if (rect.width === 0 || rect.height === 0) return; // Skip hidden elements

          const selectorInfo = generateUniqueSelector.call({ generateSimpleSelector, getImplicitRole }, element);
          if (selectorInfo) {
            elements.push({
              tag: element.tagName.toLowerCase(),
              text: element.textContent?.trim().substring(0, 100) || '',
              ...selectorInfo,
              position: {
                x: Math.round(rect.left),
                y: Math.round(rect.top),
                width: Math.round(rect.width),
                height: Math.round(rect.height)
              }
            });
          }
        });
      });

      return elements.sort((a, b) => a.priority - b.priority);
    });
  }

  static async scanPage(page, outputFile = 'selectors.json') {
    console.log(chalk.blue('🔍 Scanning page for interactive elements...'));

    const elements = await this.generateSelectors(page);

    const scanResult = {
      url: page.url(),
      timestamp: new Date().toISOString(),
      elements: elements
    };

    fs.writeFileSync(outputFile, JSON.stringify(scanResult, null, 2));

    console.log(chalk.green(`✅ Found ${elements.length} elements`));
    console.log(chalk.green(`📄 Selectors saved to: ${outputFile}`));

    // Show top recommendations
    console.log(chalk.yellow('\n🎯 Top recommended selectors:'));
    elements.slice(0, 10).forEach((el, i) => {
      const typeColor = {
        'data-attribute': chalk.green,
        'id': chalk.blue,
        'class': chalk.cyan,
        'text': chalk.magenta,
        'role-name': chalk.yellow
      }[el.type] || chalk.white;

      console.log(`  ${i + 1}. ${typeColor(el.selector)} (${el.type}) - "${el.text.substring(0, 40)}"`);
    });

    return elements;
  }

  static generateDemoConfig(elements, baseUrl, outputFile = 'generated-demo.json') {
    const config = {
      baseUrl: baseUrl,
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
          value: 2000,
          description: "Wait for page load"
        }
      ]
    };

    // Add steps for high-priority interactive elements
    const topElements = elements
      .filter(el => el.priority <= 3 && el.text.length > 0)
      .slice(0, 5);

    topElements.forEach((el, i) => {
      if (el.tag === 'button' || el.tag === 'a') {
        config.steps.push({
          action: "scroll",
          selector: el.selector,
          description: `Scroll to ${el.text.substring(0, 30)}`,
          delay: 1000
        });

        config.steps.push({
          action: "hover",
          selector: el.selector,
          description: `Hover over ${el.text.substring(0, 30)}`,
          delay: 500
        });

        config.steps.push({
          action: "click",
          selector: el.selector,
          description: `Click ${el.text.substring(0, 30)}`,
          options: { waitForSelector: true },
          delay: 2000
        });
      }
    });

    config.steps.push({
      action: "screenshot",
      value: "demo-final.png",
      description: "Take final screenshot"
    });

    fs.writeFileSync(outputFile, JSON.stringify(config, null, 2));
    console.log(chalk.green(`🤖 Auto-generated demo config: ${outputFile}`));

    return config;
  }
}

module.exports = SelectorHelper;
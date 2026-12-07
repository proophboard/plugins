const fs = require('fs-extra');
const path = require('path');
const { globSync } = require('glob');
const { marked } = require('marked');
const hljs = require('highlight.js');

const ROOT = path.resolve(__dirname, '..');
const PLUGINS_DIR = path.join(ROOT, 'plugins');
const DIST_DIR = path.join(ROOT, 'dist');

const LOGO_URL = 'https://prooph-board.com/images/favicon.png';

/**
 * Collect all plugins from plugin.json files.
 * Folder structure: plugins/{category}/{plugin-name}/ - the category is derived from the folder.
 */
function collectPlugins() {
  const files = globSync('**/plugin.json', { cwd: PLUGINS_DIR, absolute: true });

  return files.map(file => {
    const plugin = fs.readJsonSync(file);
    const pluginDir = path.dirname(file);
    const relativePath = path.relative(PLUGINS_DIR, pluginDir);
    const pathParts = relativePath.split(path.sep);

    if (pathParts.length !== 2) {
      throw new Error(`Plugin "${relativePath}" must live in plugins/{category}/{plugin-name}/`);
    }
    for (const field of ['name', 'version', 'description', 'tags', 'authors', 'license']) {
      if (plugin[field] === undefined) {
        throw new Error(`${path.join('plugins', relativePath, 'plugin.json')}: missing required field "${field}"`);
      }
    }
    if (plugin.name !== pathParts[1]) {
      throw new Error(`${relativePath}: "name" in plugin.json (${plugin.name}) must match the folder name`);
    }

    const htmlPath = path.join(pluginDir, 'plugin.html');
    if (!fs.existsSync(htmlPath)) {
      throw new Error(`plugins/${relativePath}: plugin.html is missing`);
    }
    const pluginHtml = fs.readFileSync(htmlPath, 'utf-8');

    const readmePath = path.join(pluginDir, 'README.md');
    const readmeExists = fs.existsSync(readmePath);

    // Permissions are declared in plugin.html: <!-- @permissions storage model.read -->
    const permMatch = pluginHtml.match(/<!--\s*@permissions\s+([^>]*?)\s*-->/);
    const permissions = permMatch ? permMatch[1].split(/\s+/).filter(Boolean) : [];

    return {
      ...plugin,
      title: plugin.title || plugin.name,
      category: pathParts[0],
      permissions,
      pluginHtml,
      readmeContent: readmeExists ? fs.readFileSync(readmePath, 'utf-8') : '',
      readmeExists,
      relativePath: relativePath.split(path.sep).join('/'),
      pluginDir,
      slug: plugin.name.toLowerCase(),
    };
  });
}

/**
 * Collect all unique tags from plugins
 */
function collectTags(plugins) {
  const tagMap = new Map();
  
  plugins.forEach(skill => {
    (skill.tags || []).forEach(tag => {
      if (!tagMap.has(tag)) {
        tagMap.set(tag, []);
      }
      tagMap.get(tag).push(skill);
    });
  });
  
  return tagMap;
}

/**
 * Render markdown to HTML with GitHub-flavored markdown
 */
function renderMarkdown(content, assetsBaseUrl = '') {
  let frontmatterHTML = '';
  
  // Extract YAML frontmatter (delimited by ---)
  const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---/);
  if (frontmatterMatch) {
    const frontmatter = frontmatterMatch[1];
    content = content.slice(frontmatterMatch[0].length).trimStart();
    
    // Parse key: value pairs
    const lines = frontmatter.split('\n');
    const rows = lines
      .map(line => {
        const match = line.match(/^(\S+):\s*(.*)/);
        if (!match) return '';
        const [, key, value] = match;
        // Strip surrounding quotes from value if present
        const cleanValue = value.replace(/^["']|["']$/g, '');
        return `<tr><th>${key}</th><td>${cleanValue}</td></tr>`;
      })
      .filter(Boolean)
      .join('');
    
    frontmatterHTML = `<table class="frontmatter"><tbody>${rows}</tbody></table>`;
  }
  const renderer = new marked.Renderer();
  
  // Override image renderer to handle relative paths and wrap in magnifier
  renderer.image = (href, title, text) => {
    // If href is relative and we have an assets base URL, prepend it
    if (assetsBaseUrl && href && !href.startsWith('http://') && !href.startsWith('https://')) {
      href = path.posix.join(assetsBaseUrl, href);
    }
    
    let out = `<span class="img-wrapper"><img src="${href}" alt="${text}"`;
    if (title) {
      out += ` title="${title}"`;
    }
    out += `>`;
    out += `<span class="magnify-icon"><svg viewBox="0 0 16 16" fill="currentColor"><path d="M11.742 10.344a6.5 6.5 0 10-1.397 1.398h-.001c.03.04.062.078.098.115l3.85 3.85a1 1 0 001.415-1.414l-3.85-3.85a1.007 1.007 0 00-.115-.1zM12 6.5a5.5 5.5 0 11-11 0 5.5 5.5 0 0111 0z"/></svg></span>`;
    out += `</span>`;
    return out;
  };
  
  // Override link renderer
  renderer.link = (href, title, text) => {
    // Keep external links as-is, internal links should be relative
    if (href && !href.startsWith('http://') && !href.startsWith('https://') && !href.startsWith('#')) {
      // Could be a relative path to another skill or asset
    }
    
    let out = `<a href="${href}"`;
    if (title) {
      out += ` title="${title}"`;
    }
    out += `>${text}</a>`;
    return out;
  };
  
  // Configure marked options
  marked.setOptions({
    renderer,
    gfm: true,
    breaks: true,
  });
  
  const rendered = marked.parse(content);
  return frontmatterHTML + rendered;
}

/**
 * Generate HTML page with common template
 */
function generateHTML(title, content, extraHead = '', bodyClass = '') {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title} - prooph board Plugins</title>
  <link rel="shortcut icon" href="/images/favicon.png">
  <link rel="stylesheet" href="/css/styles.css">
  ${extraHead}
</head>
<body class="${bodyClass}">
  <header class="site-header">
    <div class="container header-content">
      <div class="logo-area">
        <a href="https://prooph-board.com" class="logo-link">
          <img src="${LOGO_URL}" alt="prooph board" class="logo" onerror="this.style.display='none'">
        </a>
        <span class="site-title">prooph board Plugins</span>
      </div>
      <nav class="header-nav">
        <a href="https://skills.prooph-board.com" class="nav-link">Browse Skills</a>
        <a href="/" class="nav-link active" aria-current="page">Browse Plugins</a>
        <a href="https://github.com/proophboard/plugins" class="nav-link github-link" target="_blank" rel="noopener">
          <svg width="20" height="20" viewBox="0 0 16 16" fill="currentColor" aria-label="GitHub">
            <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/>
          </svg>
          GitHub
        </a>
        <div class="theme-toggle">
          <button class="theme-toggle-btn" id="theme-toggle" aria-label="Toggle dark mode">
            <svg class="icon-sun" width="18" height="18" viewBox="0 0 16 16" fill="currentColor">
              <path d="M8 11a3 3 0 110-6 3 3 0 010 6zm0 1a4 4 0 100-8 4 4 0 000 8zM8 0a.5.5 0 01.5.5v2a.5.5 0 01-1 0v-2A.5.5 0 018 0zm0 13a.5.5 0 01.5.5v2a.5.5 0 01-1 0v-2A.5.5 0 018 13zm8-5a.5.5 0 01-.5.5h-2a.5.5 0 010-1h2a.5.5 0 01.5.5zM3 8a.5.5 0 01-.5.5h-2a.5.5 0 010-1h2A.5.5 0 013 8zm10.657-5.657a.5.5 0 010 .707l-1.414 1.415a.5.5 0 11-.707-.708l1.414-1.414a.5.5 0 01.707 0zm-9.193 9.193a.5.5 0 010 .707l-1.414 1.414a.5.5 0 01-.707-.707l1.414-1.414a.5.5 0 01.707 0zm9.193 2.121a.5.5 0 01-.707 0l-1.414-1.414a.5.5 0 01.707-.707l1.414 1.414a.5.5 0 010 .707zM4.464 4.465a.5.5 0 01-.707 0L2.343 3.05a.5.5 0 11.707-.707l1.414 1.414a.5.5 0 010 .708z"/>
            </svg>
            <svg class="icon-moon" width="18" height="18" viewBox="0 0 16 16" fill="currentColor" style="display:none;">
              <path d="M6 .278a.768.768 0 01.08.858 7.208 7.208 0 00-.878 3.46c0 4.021 3.278 7.277 7.318 7.277.527 0 1.04-.055 1.533-.16a.787.787 0 01.81.316.733.733 0 01-.031.893A8.349 8.349 0 018.344 16C3.734 16 0 12.286 0 7.71 0 4.266 2.114 1.312 5.124.06A.752.752 0 016 .278zM4.868 5.222A.625.625 0 014.368 6c0 2.391 1.973 4.352 4.435 4.404a.625.625 0 01.39.938.625.625 0 01-.86.304 5.701 5.701 0 01-3.465-3.465.625.625 0 01.304-.86.625.625 0 01.696.301z"/>
            </svg>
          </button>
        </div>
      </nav>
    </div>
  </header>
  <main class="container main-content">
    <div class="content-layout">
      <div class="content-main">
        ${content}
      </div>
      <aside class="content-sidebar">
        <div class="sidebar-card">
          <h3 class="sidebar-card-title">Submit Your Own Plugin</h3>
          <p class="sidebar-card-text">
            Have you built a plugin for prooph board?
            Share it with the community!
          </p>
          <a href="https://github.com/proophboard/plugins/blob/main/CONTRIBUTING.md" class="sidebar-cta-button" target="_blank" rel="noopener">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
              <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/>
            </svg>
            Contribute on GitHub
          </a>
          <div class="sidebar-reward">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
              <path d="M8 0l2.5 5.1 5.5.8-4 3.9.9 5.5L8 12.7 3.1 15.3l.9-5.5-4-3.9 5.5-.8z"/>
            </svg>
            <span>Earn a <strong>free workspace seat</strong> for each accepted contribution!</span>
          </div>
        </div>
        <div class="sidebar-card">
          <h3 class="sidebar-card-title">Join the Community</h3>
          <p class="sidebar-card-text">
            Need help or want to exchange ideas with other prooph board users? Join us on Discord!
          </p>
          <a href="https://discord.gg/yWF6hvx2Ww" class="sidebar-cta-button sidebar-discord-button" target="_blank" rel="noopener">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
              <path d="M13.545 2.907a13.2 13.2 0 0 0-3.257-1.011.05.05 0 0 0-.052.025c-.141.25-.297.577-.406.833a12.2 12.2 0 0 0-3.658 0 8 8 0 0 0-.412-.833.05.05 0 0 0-.052-.025c-1.125.194-2.22.534-3.257 1.011a.04.04 0 0 0-.021.018C.356 6.024-.213 9.047.066 12.032q.003.022.021.037a13.3 13.3 0 0 0 3.995 2.02.05.05 0 0 0 .056-.019q.463-.63.818-1.329a.05.05 0 0 0-.01-.059.05.05 0 0 0-.018-.011 8.8 8.8 0 0 1-1.248-.595.05.05 0 0 1-.02-.066.05.05 0 0 1 .015-.019q.127-.095.248-.195a.05.05 0 0 1 .051-.007c2.619 1.196 5.454 1.196 8.041 0a.05.05 0 0 1 .053.007q.121.1.248.195a.05.05 0 0 1-.004.085 8 8 0 0 1-1.249.594.05.05 0 0 0-.03.03.05.05 0 0 0 .003.041c.24.465.515.909.817 1.329a.05.05 0 0 0 .056.019 13.2 13.2 0 0 0 4.001-2.02.05.05 0 0 0 .021-.037c.334-3.451-.559-6.449-2.366-9.106a.03.03 0 0 0-.02-.019m-8.198 7.307c-.789 0-1.438-.724-1.438-1.612s.637-1.613 1.438-1.613c.807 0 1.45.73 1.438 1.613 0 .888-.637 1.612-1.438 1.612m5.316 0c-.788 0-1.438-.724-1.438-1.612s.637-1.613 1.438-1.613c.807 0 1.451.73 1.438 1.613 0 .888-.631 1.612-1.438 1.612"/>
            </svg>
            Join our Discord
          </a>
        </div>
      </aside>
    </div>
  </main>
  <footer class="site-footer">
    <div class="container footer-content">
      <p>&copy; ${new Date().getFullYear()} prooph software GmbH. Licensed under MIT.</p>
    </div>
  </footer>
  <div class="image-overlay" id="image-overlay">
    <img src="" alt="" id="overlay-image">
  </div>
  <script>
    (function() {
      var toggle = document.getElementById('theme-toggle');
      if (!toggle) return;
      var sunIcon = toggle.querySelector('.icon-sun');
      var moonIcon = toggle.querySelector('.icon-moon');
      var storedTheme = localStorage.getItem('theme');
      var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      
      function setTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
        if (theme === 'dark') {
          sunIcon.style.display = 'block';
          moonIcon.style.display = 'none';
        } else {
          sunIcon.style.display = 'none';
          moonIcon.style.display = 'block';
        }
      }
      
      if (storedTheme) {
        setTheme(storedTheme);
      } else if (prefersDark) {
        setTheme('dark');
      } else {
        setTheme('light');
      }
      
      toggle.addEventListener('click', function() {
        var current = document.documentElement.getAttribute('data-theme');
        setTheme(current === 'dark' ? 'light' : 'dark');
      });
    })();

    function switchTab(tabName, btn) {
      document.querySelectorAll('.tab-button').forEach(function(b) { b.classList.remove('active'); });
      document.querySelectorAll('.tab-panel').forEach(function(p) { p.classList.remove('active'); });
      btn.classList.add('active');
      document.getElementById('tab-' + tabName).classList.add('active');
    }

    function copyGitHubUrl(url, event) {
      navigator.clipboard.writeText(url).then(function() {
        var btn = event.target.closest('.copy-url-button');
        var originalText = btn.innerHTML;
        btn.innerHTML = '<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M13.854 3.646a.5.5 0 010 .708l-7 7a.5.5 0 01-.708 0l-3.5-3.5a.5.5 0 11.708-.708L6.5 10.293l6.646-6.647a.5.5 0 01.708 0z"/></svg> Copied!';
        btn.classList.add('copied');
        setTimeout(function() {
          btn.innerHTML = originalText;
          btn.classList.remove('copied');
        }, 2000);
      }).catch(function(err) {
        console.error('Failed to copy URL:', err);
        alert('Failed to copy URL to clipboard');
      });
    }

    (function() {
      var overlay = document.getElementById('image-overlay');
      var overlayImg = document.getElementById('overlay-image');
      if (!overlay || !overlayImg) return;

      document.addEventListener('click', function(e) {
        var img = e.target.closest('.img-wrapper');
        if (img) {
          var src = img.querySelector('img').src;
          overlayImg.src = src;
          overlay.classList.add('active');
          document.body.style.overflow = 'hidden';
        } else if (e.target === overlay || e.target === overlayImg) {
          overlay.classList.remove('active');
          document.body.style.overflow = '';
        }
      });

      document.addEventListener('keydown', function(e) {
        if (e.key === 'Escape' && overlay.classList.contains('active')) {
          overlay.classList.remove('active');
          document.body.style.overflow = '';
        }
      });
    })();
  </script>
</body>
</html>`;
}

/**
 * Generate skill card HTML
 */
function generatePluginCard(skill) {
  const tagsHTML = (skill.tags || [])
    .slice(0, 4)
    .map(tag => `<a href="/tags/${tag}.html" class="tag-link">${tag}</a>`)
    .join('');
  
  return `
    <div class="skill-card">
      <a href="/plugins/${skill.slug}.html" class="skill-card-link">
        <h3 class="skill-name">${skill.title}</h3>
      </a>
      <p class="skill-version">v${skill.version}</p>
      <p class="skill-description">${skill.description.substring(0, 150)}${skill.description.length > 150 ? '...' : ''}</p>
      <div class="skill-tags">
        ${tagsHTML}
      </div>
      <div class="skill-meta">
        <span class="skill-author">${(skill.authors || []).join(', ')}</span>
        <span class="skill-license">${skill.license}</span>
      </div>
    </div>
  `;
}

/**
 * Generate the overview page (index.html)
 */
function generateOverviewPage(plugins, tagMap) {
  const categories = {};
  plugins.forEach(p => {
    (categories[p.category] = categories[p.category] || []).push(p);
  });

  const cap = (str) => str.charAt(0).toUpperCase() + str.slice(1);

  const categoriesHTML = Object.entries(categories)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([category, list]) => `
      <section class="category-section">
        <h2 class="category-title">${cap(category)} Plugins</h2>
        <div class="skill-grid">
          ${list.sort((x, y) => x.name.localeCompare(y.name)).map(generatePluginCard).join('')}
        </div>
      </section>
    `)
    .join('');

  const tagsHTML = Array.from(tagMap.entries())
    .sort((a, b) => b[1].length - a[1].length)
    .map(([tag, tagPlugins]) => `
      <a href="/tags/${tag}.html" class="tag-cloud-item" data-count="${tagPlugins.length}">
        ${tag}
        <span class="tag-count">${tagPlugins.length}</span>
      </a>
    `)
    .join('');

  const content = `
    <section class="overview-header">
      <h1>Browse Plugins</h1>
      <p class="overview-subtitle">Community plugins for prooph board</p>
      <div class="skill-count">${plugins.length} plugin${plugins.length !== 1 ? 's' : ''} available</div>
    </section>

    <section class="tag-cloud-section">
      <h2>Browse by Tags</h2>
      <div class="tag-cloud">
        ${tagsHTML}
      </div>
    </section>

    ${categoriesHTML}
  `;

  return generateHTML('Browse Plugins', content);
}

/**
 * Escape text for embedding in HTML
 */
function escapeHtml(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * Generate individual plugin detail page
 */
function generatePluginPage(plugin) {
  const tagsHTML = (plugin.tags || [])
    .map(tag => `<a href="/tags/${tag}.html" class="tag-link">${tag}</a>`)
    .join('');

  const assetsBaseUrl = `/assets/${plugin.relativePath}`;

  const renderedReadme = plugin.readmeExists
    ? renderMarkdown(plugin.readmeContent, assetsBaseUrl)
    : '<p><em>No documentation available yet.</em></p>';

  const githubUrl = `https://github.com/proophboard/plugins/tree/main/plugins/${plugin.relativePath}`;

  // The plugin source is embedded as JSON so the copy button can put the exact file content into the clipboard.
  // "<" is escaped so the content can never terminate the surrounding <script> element.
  const sourceJson = JSON.stringify(plugin.pluginHtml).replace(/</g, '\\u003c');

  const content = `
    <article class="skill-detail">
      <header class="skill-detail-header">
        <div class="skill-detail-title-section">
          <div>
            <h1 class="skill-detail-name">${plugin.title}</h1>
            <span class="skill-detail-version">v${plugin.version}</span>
          </div>
          <div class="skill-actions">
            <button class="download-button" id="copy-plugin" title="Copy the plugin code to the clipboard, then paste it into prooph board">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <path d="M4 1.5H3a2 2 0 00-2 2V14a2 2 0 002 2h10a2 2 0 002-2V3.5a2 2 0 00-2-2h-1v1h1a1 1 0 011 1V14a1 1 0 01-1 1H3a1 1 0 01-1-1V3.5a1 1 0 011-1h1v-1z"/>
                <path d="M9.5 1a.5.5 0 01.5.5v1a.5.5 0 01-.5.5h-3a.5.5 0 01-.5-.5v-1a.5.5 0 01.5-.5h3zm-3-1A1.5 1.5 0 005 1.5v1A1.5 1.5 0 006.5 4h3A1.5 1.5 0 0011 2.5v-1A1.5 1.5 0 009.5 0h-3z"/>
              </svg>
              <span class="copy-plugin-label">Copy Plugin</span>
            </button>
            <a href="${githubUrl}" class="copy-url-button" target="_blank" rel="noopener">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z"/>
              </svg>
              Source
            </a>
          </div>
        </div>
        <p class="skill-detail-description">${plugin.description}</p>
      </header>

      <div class="skill-detail-meta">
        <div class="meta-item">
          <span class="meta-label">Author</span>
          <span class="meta-value">${(plugin.authors || []).join(', ')}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">License</span>
          <span class="meta-value">${plugin.license}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">Category</span>
          <span class="meta-value">${plugin.category}</span>
        </div>
        <div class="meta-item">
          <span class="meta-label">Permissions</span>
          <span class="meta-value">${plugin.permissions.length ? plugin.permissions.join(', ') : 'none'}</span>
        </div>
        <div class="meta-item tags-meta">
          <span class="meta-label">Tags</span>
          <div class="skill-tags">
            ${tagsHTML}
          </div>
        </div>
      </div>

      <div class="skill-detail-tabs">
        <button class="tab-button active" data-tab="readme" onclick="switchTab('readme', this)">Documentation</button>
        <button class="tab-button" data-tab="source" onclick="switchTab('source', this)">plugin.html</button>
      </div>

      <div class="tab-panel active" id="tab-readme">
        <div class="markdown-body">
          ${renderedReadme}
        </div>
      </div>

      <div class="tab-panel" id="tab-source">
        <div class="markdown-body">
          <pre><code class="hljs language-html">${hljs.highlight(plugin.pluginHtml, { language: 'xml' }).value}</code></pre>
        </div>
      </div>
    </article>
    <script type="application/json" id="plugin-source">${sourceJson}</script>
    <script>
      (function() {
        var btn = document.getElementById('copy-plugin');
        var source = JSON.parse(document.getElementById('plugin-source').textContent);
        btn.addEventListener('click', function() {
          var label = btn.querySelector('.copy-plugin-label');
          navigator.clipboard.writeText(source).then(function() {
            label.textContent = 'Copied!';
            setTimeout(function() { label.textContent = 'Copy Plugin'; }, 2000);
          }).catch(function(err) {
            console.error('Failed to copy plugin:', err);
            alert('Failed to copy plugin to clipboard');
          });
        });
      })();
    </script>
  `;

  return generateHTML(plugin.title, content);
}

/**
 * Generate tag page showing all skills with that tag
 */
function generateTagPage(tag, skills) {
  const skillsHTML = skills.map(generatePluginCard).join('');
  
  const content = `
    <section class="tag-page">
      <nav class="breadcrumb">
        <a href="/">Plugins</a> &rsaquo; <span class="breadcrumb-current">${tag}</span>
      </nav>
      <h1 class="tag-title">
        <span class="tag-badge">${tag}</span>
        <span class="tag-skill-count">${skills.length} plugin${skills.length !== 1 ? 's' : ''}</span>
      </h1>
      <p class="tag-description">Plugins tagged with "${tag}"</p>
      <div class="skill-grid">
        ${skillsHTML}
      </div>
    </section>
  `;
  
  return generateHTML(`Tag: ${tag}`, content);
}

/**
 * Copy all files of a plugin folder (images, configs, ...) to dist/assets so README.md can reference them.
 */
function copyAssets(plugins) {
  plugins.forEach(plugin => {
    const destDir = path.join(DIST_DIR, 'assets', plugin.relativePath);
    fs.copySync(plugin.pluginDir, destDir, {
      filter: (src) => !['README.md', 'plugin.json'].includes(path.basename(src)),
    });
  });
}

/**
 * Main build function
 */
async function build() {
  console.log('Building prooph board Plugins website...');
  
  // Clean dist directory
  await fs.remove(DIST_DIR);
  await fs.ensureDir(DIST_DIR);
  
  // Collect plugins
  const plugins = collectPlugins();
  console.log(`Found ${plugins.length} plugins`);
  
  // Collect tags
  const tagMap = collectTags(plugins);
  console.log(`Found ${tagMap.size} unique tags`);
  
  // Create CSS directory
  await fs.ensureDir(path.join(DIST_DIR, 'css'));
  
  // Create plugins directory
  await fs.ensureDir(path.join(DIST_DIR, 'plugins'));
  
  // Create tags directory
  await fs.ensureDir(path.join(DIST_DIR, 'tags'));
  
  // Copy CSS
  const cssPath = path.join(__dirname, 'styles.css');
  await fs.copy(cssPath, path.join(DIST_DIR, 'css', 'styles.css'));
  console.log('Copied CSS');

  // Download favicon
  const imagesDir = path.join(DIST_DIR, 'images');
  await fs.ensureDir(imagesDir);
  const faviconUrl = LOGO_URL;
  const response = await fetch(faviconUrl);
  const buffer = await response.arrayBuffer();
  await fs.writeFile(path.join(imagesDir, 'favicon.png'), Buffer.from(buffer));
  console.log('Downloaded favicon');
  
  // Generate overview page
  const overviewHTML = generateOverviewPage(plugins, tagMap);
  await fs.writeFile(path.join(DIST_DIR, 'index.html'), overviewHTML);
  console.log('Generated index.html');
  
  // Generate plugin pages
  for (const plugin of plugins) {
    await fs.writeFile(path.join(DIST_DIR, 'plugins', `${plugin.slug}.html`), generatePluginPage(plugin));
  }
  console.log(`Generated ${plugins.length} plugin pages`);

  // Generate tag pages
  for (const [tag, tagSkills] of tagMap) {
    const tagHTML = generateTagPage(tag, tagSkills);
    await fs.writeFile(path.join(DIST_DIR, 'tags', `${tag}.html`), tagHTML);
  }
  console.log(`Generated ${tagMap.size} tag pages`);
  
  // Copy assets
  copyAssets(plugins);
  console.log('Copied assets');
  
  console.log('Build complete! Output in dist/');
}

build().catch(err => {
  console.error('Build failed:', err);
  process.exit(1);
});

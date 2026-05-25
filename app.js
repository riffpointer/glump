/**
 * GLUMP Prompt Studio - Core Application Logic
 * Local-First AI Prompt Engineering Workbench
 * Developed by RiffPointer
 */

// --- Global Application State ---
let prompts = [];
let activePromptId = null;
let apiSettings = {
  apiKey: '',
  model: 'gemini-1.5-flash'
};
let currentCategoryFilter = 'all';
let currentSearchQuery = '';

// --- Glyphicon Mapper for Legacy bi-* Icons ---
function getGlyphiconClass(biIconName) {
  const mapper = {
    'bi-file-earmark-text': 'glyphicon-file',
    'bi-code-slash': 'glyphicon-console',
    'bi-pencil-fill': 'glyphicon-pencil',
    'bi-megaphone-fill': 'glyphicon-bullhorn',
    'bi-chat-left-dots-fill': 'glyphicon-comment',
    'bi-database-fill': 'glyphicon-hdd',
    'bi-translate': 'glyphicon-globe',
    'bi-magic': 'glyphicon-flash',
    'bi-pie-chart-fill': 'glyphicon-stats',
    'bi-hash': 'glyphicon-tag'
  };
  const mapped = mapper[biIconName];
  if (mapped) return mapped;
  if (biIconName && biIconName.startsWith('glyphicon-')) return biIconName;
  return 'glyphicon-file';
}

// --- Default Library Templates ---
const DEFAULT_PROMPTS = [
  {
    id: 'ts-utility-gen',
    title: 'TypeScript Utility Generator',
    category: 'Coding',
    icon: 'bi-code-slash',
    description: 'Generates custom TypeScript helper types with comprehensive JSDoc descriptions.',
    tags: ['typescript', 'utilities', 'type-safety'],
    systemPrompt: 'You are a Principal TypeScript compiler engineer and systems architect. Write extremely clean, robust, performance-optimized utility types. Return ONLY the code inside a standard markdown code block, followed by short use cases.',
    template: 'Create a TypeScript utility type called `{{utility_name}}` that performs the following operation: `{{operation_description}}`.\n\nRequirements:\n- Must be fully type-safe without using the `any` or `infer` keyword inappropriately.\n- Include clean documentation commenting explaining constraints.\n- Provide exactly two sample use cases demonstrating edge cases.\n\nCode context for application:\n```typescript\n{{existing_code_context}}\n```',
    created: '2026-05-25T12:00:00.000Z',
    modified: '2026-05-25T12:00:00.000Z'
  },
  {
    id: 'linkedin-story-writer',
    title: 'LinkedIn Story Writer',
    category: 'Marketing',
    icon: 'bi-megaphone-fill',
    description: 'Transforms technical milestones into viral conversational narratives.',
    tags: ['linkedin', 'copywriting', 'personal-brand'],
    systemPrompt: 'You are an elite developer evangelist and social media copywriter. You write compelling technical narratives that resonate with professionals. Do not use corporate jargon or marketing fluff.',
    template: 'Write a high-engagement LinkedIn post about the following event/milestone: `{{milestone}}`.\n\nStyle guidelines:\n- Hook: Start with a strong first line related to `{{primary_hook}}`.\n- Story arc: Explain the struggle, the pivot, and the outcome.\n- Tone: `{{narrative_tone}}` (e.g., humble, enthusiastic, scientific).\n- Call to action: End with a question asking the audience `{{cta_question}}`.\n\nDo not use more than 3 emojis. Keep paragraphs short (1-2 sentences).',
    created: '2026-05-25T12:05:00.000Z',
    modified: '2026-05-25T12:05:00.000Z'
  },
  {
    id: 'sql-query-generator',
    title: 'SQL Schema Query Optimizer',
    category: 'Coding',
    icon: 'bi-database-fill',
    description: 'Write clean, optimized relational SQL queries with detailed schema mapping.',
    tags: ['database', 'sql', 'performance'],
    systemPrompt: 'You are an expert DBA. Write highly readable and optimized SQL statements. Capitalize all SQL keywords (SELECT, FROM, JOIN, WHERE, GROUP BY). Do not write introductory chatter.',
    template: 'Generate a SQL query for a `{{database_dialect}}` database to accomplish the following task: `{{task_description}}`.\n\nDatabase Schema context:\n```sql\n{{table_schemas}}\n```\n\nOptimizations desired:\n- Avoid subqueries if joins are more efficient.\n- Add appropriate indexing suggestions if relevant to `{{indexing_target}}`.',
    created: '2026-05-25T12:10:00.000Z',
    modified: '2026-05-25T12:10:00.000Z'
  }
];

// --- App Initialization ---
document.addEventListener('DOMContentLoaded', () => {
  loadData();
  setupEventListeners();
  renderSidebar();
  updateCategoryBadges();
  selectDefaultPrompt();
});

// --- LocalStorage Persistence Engine ---
function loadData() {
  // Load prompts
  const savedPrompts = localStorage.getItem('glump_prompts');
  if (savedPrompts) {
    try {
      prompts = JSON.parse(savedPrompts);
    } catch (e) {
      console.error("Failed to parse local library data, loading default templates.", e);
      prompts = [...DEFAULT_PROMPTS];
    }
  } else {
    prompts = [...DEFAULT_PROMPTS];
    savePromptsToStorage();
  }

  // Load settings
  const savedKey = localStorage.getItem('glump_gemini_api_key') || '';
  const savedModel = localStorage.getItem('glump_gemini_model') || 'gemini-1.5-flash';
  apiSettings.apiKey = savedKey;
  apiSettings.model = savedModel;

  // Set values in settings fields
  document.getElementById('settings-api-key').value = savedKey;
  document.getElementById('settings-gemini-model').value = savedModel;
}

function savePromptsToStorage() {
  localStorage.setItem('glump_prompts', JSON.stringify(prompts));
  updateCategoryBadges();
}

function saveSettingsToStorage() {
  localStorage.setItem('glump_gemini_api_key', apiSettings.apiKey);
  localStorage.setItem('glump_gemini_model', apiSettings.model);
}

// --- Sidebar Render Engine ---
function renderSidebar() {
  const container = document.getElementById('prompts-list-container');
  container.innerHTML = '';

  // Filter prompts by category and search query
  const filteredPrompts = prompts.filter(p => {
    const matchesCategory = currentCategoryFilter === 'all' || p.category === currentCategoryFilter;
    const matchesSearch = currentSearchQuery === '' || 
      p.title.toLowerCase().includes(currentSearchQuery.toLowerCase()) ||
      p.description.toLowerCase().includes(currentSearchQuery.toLowerCase()) ||
      p.tags.some(tag => tag.toLowerCase().includes(currentSearchQuery.toLowerCase()));
    
    return matchesCategory && matchesSearch;
  });

  if (filteredPrompts.length === 0) {
    container.innerHTML = `
      <div style="padding: 15px; text-align: center; color: #7f8c8d; font-size: 11px; font-style: italic;">
        No prompts found matching criteria.
      </div>
    `;
    return;
  }

  // Sort prompts: modified descending
  filteredPrompts.sort((a, b) => new Date(b.modified) - new Date(a.modified));

  filteredPrompts.forEach(prompt => {
    const item = document.createElement('div');
    item.className = `prompt-item ${prompt.id === activePromptId ? 'active' : ''}`;
    item.dataset.id = prompt.id;
    
    item.innerHTML = `
      <div class="prompt-item-header">
        <i class="glyphicon ${getGlyphiconClass(prompt.icon || 'bi-file-earmark-text')}"></i>
        <span>${escapeHTML(prompt.title)}</span>
      </div>
      <div class="prompt-item-desc">${prompt.description ? escapeHTML(prompt.description) : '<i>No description</i>'}</div>
    `;

    item.addEventListener('click', () => {
      selectPrompt(prompt.id);
    });

    container.appendChild(item);
  });
}

function updateCategoryBadges() {
  const counts = {
    all: prompts.length,
    Coding: 0,
    Writing: 0,
    Marketing: 0,
    Chatbots: 0,
    General: 0
  };

  prompts.forEach(p => {
    if (counts[p.category] !== undefined) {
      counts[p.category]++;
    } else {
      counts.General++;
    }
  });

  document.getElementById('badge-all').textContent = counts.all;
  document.getElementById('badge-coding').textContent = counts.Coding;
  document.getElementById('badge-writing').textContent = counts.Writing;
  document.getElementById('badge-marketing').textContent = counts.Marketing;
  document.getElementById('badge-chatbots').textContent = counts.Chatbots;
  document.getElementById('badge-general').textContent = counts.General;
}

function selectDefaultPrompt() {
  if (prompts.length > 0) {
    selectPrompt(prompts[0].id);
  } else {
    showEmptyState(true);
  }
}

// --- Active Workspace Operations ---
function selectPrompt(id) {
  activePromptId = id;
  const prompt = prompts.find(p => p.id === id);

  if (!prompt) {
    showEmptyState(true);
    return;
  }

  showEmptyState(false);

  // Update active state in sidebar list
  document.querySelectorAll('.prompt-item').forEach(el => {
    el.classList.toggle('active', el.dataset.id === id);
  });

  // Populate Header elements
  document.getElementById('prompt-display-title').textContent = prompt.title;
  
  const descEl = document.getElementById('prompt-display-desc');
  if (prompt.description && prompt.description.trim()) {
    descEl.textContent = prompt.description;
    descEl.style.fontStyle = 'normal';
    descEl.style.color = 'var(--text-muted)';
  } else {
    descEl.innerHTML = '<i>No description provided.</i>';
    descEl.style.fontStyle = 'italic';
    descEl.style.color = '#7f8c8d';
  }
  
  document.getElementById('prompt-display-category').textContent = prompt.category;
  
  // Set Icon
  const iconBox = document.getElementById('prompt-display-icon');
  iconBox.className = 'workspace-title-icon';
  iconBox.innerHTML = `<i class="glyphicon ${getGlyphiconClass(prompt.icon || 'bi-file-earmark-text')}"></i>`;

  // Render Tags
  const tagsContainer = document.getElementById('prompt-display-tags');
  tagsContainer.innerHTML = '';
  if (prompt.tags && prompt.tags.length > 0) {
    prompt.tags.forEach(tag => {
      const span = document.createElement('span');
      span.className = 'workspace-tag-pill';
      span.textContent = tag;
      tagsContainer.appendChild(span);
    });
  } else {
    const span = document.createElement('span');
    span.className = 'workspace-tag-pill';
    span.textContent = 'no-tags';
    tagsContainer.appendChild(span);
  }

  // Populate Editor Fields
  document.getElementById('edit-title').value = prompt.title;
  document.getElementById('edit-category').value = prompt.category;
  document.getElementById('edit-icon').value = prompt.icon || 'bi-file-earmark-text';
  document.getElementById('edit-tags').value = (prompt.tags || []).join(', ');
  document.getElementById('edit-desc').value = prompt.description || '';
  document.getElementById('edit-system-prompt').value = prompt.systemPrompt || '';
  
  document.getElementById('edit-template').value = prompt.template;

  // Build Playground Panel
  buildVariablesPlayground(prompt);

  // Default to Playground Tab
  switchWorkspaceTab('playground');
}

function showEmptyState(show) {
  const emptyState = document.getElementById('workspace-empty-state');
  const activeContent = document.getElementById('workspace-active-content');
  if (show) {
    emptyState.style.display = 'flex';
    activeContent.style.display = 'none';
    activePromptId = null;
  } else {
    emptyState.style.display = 'none';
    activeContent.style.display = 'flex';
  }
}

function switchWorkspaceTab(tabName) {
  // Toggle tab buttons
  document.getElementById('tab-btn-playground').classList.toggle('active', tabName === 'playground');
  document.getElementById('tab-btn-editor').classList.toggle('active', tabName === 'editor');

  // Toggle tab panels
  document.getElementById('panel-playground').classList.toggle('active', tabName === 'playground');
  document.getElementById('panel-editor').classList.toggle('active', tabName === 'editor');
}

// --- Real-time Variable Compilation Engine ---
function extractVariables(templateText) {
  const regex = /{{\s*([a-zA-Z0-9_-]+)\s*}}/g;
  const matches = [];
  let match;
  while ((match = regex.exec(templateText)) !== null) {
    const varName = match[1].trim();
    if (!matches.includes(varName)) {
      matches.push(varName);
    }
  }
  return matches;
}

function buildVariablesPlayground(prompt) {
  const variables = extractVariables(prompt.template);
  const container = document.getElementById('variables-form-container');
  container.innerHTML = '';

  // Setup System Instructions Preview inside dark box
  const sysPreviewBlock = document.getElementById('system-prompt-preview-block');
  const sysPreviewText = document.getElementById('system-prompt-display-text');
  
  if (prompt.systemPrompt && prompt.systemPrompt.trim()) {
    sysPreviewBlock.style.display = 'block';
    sysPreviewText.textContent = prompt.systemPrompt;
  } else {
    sysPreviewBlock.style.display = 'none';
    sysPreviewText.textContent = '';
  }

  if (variables.length === 0) {
    container.innerHTML = `
      <div class="no-variables-alert">
        <i class="glyphicon glyphicon-info-sign"></i>
        <div style="font-weight: 700; font-size: 12px; color: #4a505b;">Static Template</div>
        <div style="font-size: 11px;">This prompt doesn't contain any dynamic variable brackets. The entire compiled blueprint is ready to copy!</div>
      </div>
    `;
    updateCompiledOutput(prompt.template, {});
    return;
  }

  // Generate input fields for variables
  const inputValues = {};
  
  variables.forEach(vName => {
    const item = document.createElement('div');
    item.className = 'variable-item';

    // Pretty label with var name
    const label = document.createElement('label');
    label.className = 'variable-label';
    
    // Convert snake_case or camelCase to Sentence Case for friendly labels
    const friendlyLabelName = vName
      .replace(/_/g, ' ')
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, str => str.toUpperCase());
    
    label.innerHTML = `
      <span>${escapeHTML(friendlyLabelName)}</span>
      <span class="variable-placeholder-mono">{{${escapeHTML(vName)}}}</span>
    `;

    // Guess input type (if context hints at code or long description, render textarea)
    const isLong = vName.toLowerCase().includes('code') || 
                  vName.toLowerCase().includes('description') || 
                  vName.toLowerCase().includes('context') || 
                  vName.toLowerCase().includes('schema');

    const input = document.createElement(isLong ? 'textarea' : 'input');
    input.className = 'variable-input';
    if (isLong) {
      input.classList.add('variable-textarea');
      input.rows = 3;
    } else {
      input.type = 'text';
    }
    input.dataset.variable = vName;
    input.placeholder = `Enter value for ${friendlyLabelName.toLowerCase()}...`;
    
    // Set initial placeholder compilation value
    inputValues[vName] = '';

    // Real-time keystroke compilation listener
    input.addEventListener('input', () => {
      inputValues[vName] = input.value;
      updateCompiledOutput(prompt.template, inputValues);
    });

    item.appendChild(label);
    item.appendChild(input);
    container.appendChild(item);
  });

  // Perform initial preview draw
  updateCompiledOutput(prompt.template, inputValues);
}

function updateCompiledOutput(template, values) {
  const textarea = document.getElementById('compiled-prompt-textarea');
  let compiledText = template;

  // Replace double curly brackets {{var}}
  Object.keys(values).forEach(key => {
    const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
    const userVal = values[key];
    
    // If user left it empty, keep standard bracket indicator in raw view
    if (userVal.trim() === '') {
      compiledText = compiledText.replace(regex, `{{${key}}}`);
    } else {
      compiledText = compiledText.replace(regex, userVal);
    }
  });

  textarea.value = compiledText;
}

// --- Form Submissions and Crud Operations ---
async function handleSavePromptForm() {
  const prompt = prompts.find(p => p.id === activePromptId);
  if (!prompt) return;

  const titleVal = document.getElementById('edit-title').value.trim();
  const categoryVal = document.getElementById('edit-category').value;
  const iconVal = document.getElementById('edit-icon').value;
  const tagsVal = document.getElementById('edit-tags').value;
  const descVal = document.getElementById('edit-desc').value.trim();
  const systemPromptVal = document.getElementById('edit-system-prompt').value.trim();
  const templateVal = document.getElementById('edit-template').value;

  if (!titleVal || !templateVal) {
    await showAlert("Validation Error", "Title and Prompt Template fields are required.");
    return;
  }

  // Split comma-separated tags
  const tagsArray = tagsVal
    .split(',')
    .map(tag => tag.trim())
    .filter(tag => tag !== '');

  // Update object
  prompt.title = titleVal;
  prompt.category = categoryVal;
  prompt.icon = iconVal;
  prompt.tags = tagsArray;
  prompt.description = descVal;
  prompt.systemPrompt = systemPromptVal;
  prompt.template = templateVal;
  prompt.modified = new Date().toISOString();

  savePromptsToStorage();
  renderSidebar();
  selectPrompt(prompt.id);
}

function handleAddPrompt() {
  const newId = 'prompt-' + Date.now();
  const newPrompt = {
    id: newId,
    title: 'New AI Prompt Template',
    category: 'General',
    icon: 'bi-file-earmark-text',
    description: '',
    tags: ['custom'],
    systemPrompt: '',
    template: 'Write your prompt instructions here, including any dynamic {{variables_and_fields}} you want to test.',
    created: new Date().toISOString(),
    modified: new Date().toISOString()
  };

  prompts.unshift(newPrompt);
  savePromptsToStorage();
  renderSidebar();
  selectPrompt(newId);
  
  // Directly switch to the editor tab to let the user construct immediately
  switchWorkspaceTab('editor');
  document.getElementById('edit-title').focus();
}

async function handleDeletePrompt() {
  if (!activePromptId) return;

  const prompt = prompts.find(p => p.id === activePromptId);
  if (!prompt) return;

  const confirmDelete = await showConfirm("Confirm Delete", `Are you sure you want to permanently delete the prompt "${prompt.title}"?`);
  if (!confirmDelete) return;

  prompts = prompts.filter(p => p.id !== activePromptId);
  savePromptsToStorage();
  renderSidebar();
  selectDefaultPrompt();
}

// --- Clipboard operations ---
function handleCopyCompiled() {
  const textarea = document.getElementById('compiled-prompt-textarea');
  if (!textarea) return;

  const textToCopy = textarea.value;
  if (!textToCopy) return;

  const btn = document.getElementById('workspace-copy-btn');
  const originalHTML = btn.innerHTML;

  navigator.clipboard.writeText(textToCopy)
    .then(() => {
      btn.innerHTML = `<i class="glyphicon glyphicon-ok"></i> Copied!`;
      setTimeout(() => {
        btn.innerHTML = originalHTML;
      }, 1500);
    })
    .catch(err => {
      console.error("Failed to copy text: ", err);
      // Fallback
      textarea.select();
      document.execCommand('copy');
      btn.innerHTML = `<i class="glyphicon glyphicon-ok"></i> Copied!`;
      setTimeout(() => {
        btn.innerHTML = originalHTML;
      }, 1500);
    });
}

// --- Gemini API Connector Block ---
async function testGeminiConnection() {
  const apiKeyInput = document.getElementById('settings-api-key').value.trim();
  const selectedModel = document.getElementById('settings-gemini-model').value;
  const statusBanner = document.getElementById('test-status-banner');
  const statusPill = document.getElementById('test-status-pill');
  const statusText = document.getElementById('test-status-text');

  if (!apiKeyInput) {
    statusBanner.style.display = 'flex';
    statusBanner.style.backgroundColor = '#fdf2f2';
    statusBanner.style.border = '1px solid #f8b4b4';
    statusBanner.style.color = '#9b1c1c';
    statusPill.className = 'status-pill danger';
    statusText.textContent = 'Please enter an API Key first.';
    return;
  }

  // Display pending state
  statusBanner.style.display = 'flex';
  statusBanner.style.backgroundColor = '#fef7e0';
  statusBanner.style.border = '1px solid #fce8b2';
  statusBanner.style.color = '#b06000';
  statusPill.className = 'status-pill';
  statusPill.style.backgroundColor = '#f39c12';
  statusPill.style.boxShadow = '0 0 4px #f39c12';
  statusText.textContent = 'Contacting Gemini AI Gateway...';

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${selectedModel}:generateContent?key=${apiKeyInput}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: "Respond only with the exact word 'CONNECTED'." }] }]
      })
    });

    const data = await response.json();
    
    if (response.ok && data.candidates && data.candidates[0].content.parts[0].text) {
      statusBanner.style.backgroundColor = '#def7ec';
      statusBanner.style.border = '1px solid #bcf0da';
      statusBanner.style.color = '#03543f';
      statusPill.className = 'status-pill success';
      statusText.textContent = `Success! Connected to Gemini API. Model: ${selectedModel}`;
      
      // Save valid settings
      apiSettings.apiKey = apiKeyInput;
      apiSettings.model = selectedModel;
      saveSettingsToStorage();
    } else {
      throw new Error(data.error?.message || "Invalid response format");
    }
  } catch (error) {
    statusBanner.style.backgroundColor = '#fdf2f2';
    statusBanner.style.border = '1px solid #f8b4b4';
    statusBanner.style.color = '#9b1c1c';
    statusPill.className = 'status-pill danger';
    statusText.textContent = `Connection Failed: ${error.message}`;
  }
}

// Specialized Prompt Builder System Prompt
const PROMPT_BUILDER_SYSTEM = `You are an expert AI Prompt Engineer. Your task is to design a high-quality prompt template based on the user's requirements.
You must output a single JSON object with EXACTLY the following fields:
{
  "title": "A short, descriptive, professional title",
  "category": "One of: Coding, Writing, Marketing, Chatbots, General",
  "icon": "One of: bi-file-earmark-text, bi-code-slash, bi-pencil-fill, bi-megaphone-fill, bi-chat-left-dots-fill, bi-database-fill, bi-translate, bi-magic, bi-pie-chart-fill, bi-hash",
  "description": "A 1-sentence explanation of what this prompt template does",
  "tags": ["tag1", "tag2", "tag3"],
  "systemPrompt": "System prompt instructions specifying the AI role, style, constraints, or format. Leave empty if not needed.",
  "template": "The core prompt template. It MUST include one or more dynamic variables enclosed in double curly braces, like {{variable_name}}. Make sure variables are descriptive."
}

Make sure the prompt is elegant, professional, highly effective, and structured. Do not output any markdown formatting like \`\`\`json or wrapping - return ONLY the raw JSON string so it can be parsed directly.`;

// Storage for temporary generated prompt
let temporaryGeneratedPrompt = null;

async function handleGeneratePromptAI() {
  const instruction = document.getElementById('ai-builder-input').value.trim();
  const loader = document.getElementById('ai-builder-loading');
  const previewWrapper = document.getElementById('ai-builder-preview-wrapper');
  
  if (!instruction) {
    await showAlert("AI Builder Error", "Please explain what kind of prompt you want Gemini to build.");
    return;
  }

  if (!apiSettings.apiKey) {
    await showAlert("API Key Required", "Please configure your Gemini API Key in the 'API Settings' tab first.");
    // Auto switch to API tab
    switchSettingsTab('tab-api-key');
    return;
  }

  // Loader state
  loader.style.display = 'flex';
  previewWrapper.style.display = 'none';
  const genBtn = document.getElementById('ai-builder-generate-btn');
  genBtn.disabled = true;

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${apiSettings.model}:generateContent?key=${apiSettings.apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: PROMPT_BUILDER_SYSTEM }]
        },
        contents: [{
          parts: [{ text: `Generate a prompt template for: ${instruction}` }]
        }],
        generationConfig: {
          responseMimeType: "application/json"
        }
      })
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error?.message || "Failed to contact Gemini API");
    }

    const rawText = data.candidates[0].content.parts[0].text;
    const cleanJson = JSON.parse(rawText.trim());

    // Basic structure check
    if (!cleanJson.title || !cleanJson.template) {
      throw new Error("Gemini returned invalid prompt structure.");
    }

    // Set temp prompt
    temporaryGeneratedPrompt = {
      id: 'prompt-' + Date.now(),
      title: cleanJson.title,
      category: ['Coding', 'Writing', 'Marketing', 'Chatbots', 'General'].includes(cleanJson.category) ? cleanJson.category : 'General',
      icon: cleanJson.icon || 'bi-file-earmark-text',
      description: cleanJson.description || 'Generated by Gemini AI Prompt Studio.',
      tags: Array.isArray(cleanJson.tags) ? cleanJson.tags : ['ai-generated'],
      systemPrompt: cleanJson.systemPrompt || '',
      template: cleanJson.template,
      created: new Date().toISOString(),
      modified: new Date().toISOString()
    };

    // Populate preview card
    document.getElementById('ai-builder-preview-title').innerHTML = `
      <span><i class="glyphicon ${getGlyphiconClass(temporaryGeneratedPrompt.icon)}"></i> ${escapeHTML(temporaryGeneratedPrompt.title)}</span>
      <span class="workspace-meta-tag">${temporaryGeneratedPrompt.category}</span>
    `;
    document.getElementById('ai-builder-preview-desc').textContent = temporaryGeneratedPrompt.description;
    document.getElementById('ai-builder-preview-template').textContent = temporaryGeneratedPrompt.template;
    
    // Show preview
    previewWrapper.style.display = 'block';
  } catch (error) {
    await showAlert("AI Builder Error", "AI generation failed: " + error.message);
  } finally {
    loader.style.display = 'none';
    genBtn.disabled = false;
  }
}

function handleAcceptGeneratedPrompt() {
  if (!temporaryGeneratedPrompt) return;

  prompts.unshift(temporaryGeneratedPrompt);
  savePromptsToStorage();
  renderSidebar();
  selectPrompt(temporaryGeneratedPrompt.id);
  
  // Close settings modal
  closeModal('settings-modal');
  
  // Reset builder state
  document.getElementById('ai-builder-input').value = '';
  document.getElementById('ai-builder-preview-wrapper').style.display = 'none';
  temporaryGeneratedPrompt = null;
}

// AI Refinement Call
async function handleRefinePromptAI() {
  const currentPrompt = prompts.find(p => p.id === activePromptId);
  if (!currentPrompt) return;

  const instructions = document.getElementById('ai-refine-instructions').value.trim();
  const loader = document.getElementById('ai-refine-loading');
  const submitBtn = document.getElementById('ai-refine-submit-btn');

  if (!instructions) {
    await showAlert("AI Refinement Error", "Please explain what edits or additions you want to make.");
    return;
  }

  if (!apiSettings.apiKey) {
    await showAlert("API Key Required", "Please configure your Gemini API Key in the Settings control panel first.");
    closeModal('refine-modal');
    openModal('settings-modal');
    switchSettingsTab('tab-api-key');
    return;
  }

  loader.style.display = 'flex';
  submitBtn.disabled = true;

  const refinementSystemPrompt = `You are an expert AI Prompt Engineer. The user has an existing prompt template and wants to modify/refine it based on their feedback.
You must output a single JSON object containing the modified properties in EXACTLY the same schema:
{
  "title": "A short, descriptive, professional title",
  "category": "One of: Coding, Writing, Marketing, Chatbots, General",
  "icon": "One of: bi-file-earmark-text, bi-code-slash, bi-pencil-fill, bi-megaphone-fill, bi-chat-left-dots-fill, bi-database-fill, bi-translate, bi-magic, bi-pie-chart-fill, bi-hash",
  "description": "A 1-sentence explanation of what this prompt template does",
  "tags": ["tag1", "tag2", "tag3"],
  "systemPrompt": "System prompt instructions specifying the AI role, style, constraints, or format. Leave empty if not needed.",
  "template": "The core prompt template. It MUST include one or more dynamic variables enclosed in double curly braces, like {{variable_name}}. Make sure variables are descriptive."
}

Do not output any markdown code blocks or formatting. Return ONLY the raw JSON string so it can be parsed directly. Maintain the style, variables and core functionality unless explicitly told to change them.`;

  try {
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${apiSettings.model}:generateContent?key=${apiSettings.apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: refinementSystemPrompt }]
        },
        contents: [{
          parts: [{ text: `Current Prompt Data JSON:\n${JSON.stringify(currentPrompt)}\n\nUser Refinement Instructions:\n${instructions}` }]
        }],
        generationConfig: {
          responseMimeType: "application/json"
        }
      })
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error?.message || "Failed to contact Gemini API");
    }

    const rawText = data.candidates[0].content.parts[0].text;
    const cleanJson = JSON.parse(rawText.trim());

    if (!cleanJson.title || !cleanJson.template) {
      throw new Error("Invalid response schema from Gemini API");
    }

    // Apply refined values
    currentPrompt.title = cleanJson.title;
    currentPrompt.category = cleanJson.category || currentPrompt.category;
    currentPrompt.icon = cleanJson.icon || currentPrompt.icon;
    currentPrompt.description = cleanJson.description || currentPrompt.description;
    currentPrompt.tags = Array.isArray(cleanJson.tags) ? cleanJson.tags : currentPrompt.tags;
    currentPrompt.systemPrompt = cleanJson.systemPrompt || '';
    currentPrompt.template = cleanJson.template;
    currentPrompt.modified = new Date().toISOString();

    savePromptsToStorage();
    renderSidebar();
    selectPrompt(currentPrompt.id);
    
    // Clear and close modal
    document.getElementById('ai-refine-instructions').value = '';
    closeModal('refine-modal');
  } catch (error) {
    await showAlert("AI Refinement Error", "AI Refinement failed: " + error.message);
  } finally {
    loader.style.display = 'none';
    submitBtn.disabled = false;
  }
}

// --- Library Backup / Restore (JSON) ---
function exportLibraryJSON() {
  const jsonStr = JSON.stringify(prompts, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  
  const link = document.createElement('a');
  link.href = url;
  link.download = `glump_prompts_backup_${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  
}

function importLibraryJSON(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = async function(e) {
    try {
      const importedData = JSON.parse(e.target.result);
      
      if (!Array.isArray(importedData)) {
        throw new Error("Imported JSON must be a list array of prompts.");
      }

      // Check schema on a basic level
      const isValid = importedData.every(item => item.title && item.template);
      if (!isValid) {
        throw new Error("Invalid prompt format. Make sure title and template properties are present.");
      }

      // Sanitize fields and ensure unique IDs
      const sanitized = importedData.map(item => ({
        id: item.id || 'prompt-' + Math.random().toString(36).substr(2, 9),
        title: item.title,
        category: ['Coding', 'Writing', 'Marketing', 'Chatbots', 'General'].includes(item.category) ? item.category : 'General',
        icon: item.icon || 'bi-file-earmark-text',
        description: item.description || '',
        tags: Array.isArray(item.tags) ? item.tags : [],
        systemPrompt: item.systemPrompt || '',
        template: item.template,
        created: item.created || new Date().toISOString(),
        modified: item.modified || new Date().toISOString()
      }));

      // Overwrite prompts
      prompts = sanitized;
      savePromptsToStorage();
      renderSidebar();
      selectDefaultPrompt();
    } catch (err) {
      await showAlert("Import Error", "Failed to import library: " + err.message);
    }
  };
  reader.readAsText(file);
  
  // Clear file input so it can be uploaded again
  event.target.value = '';
}

async function resetLibraryToDefault() {
  const confirmReset = await showConfirm("Confirm Reset", "Are you sure you want to reset your prompt library? This will delete all customized templates and restore the standard sample prompts.");
  if (!confirmReset) return;

  prompts = [...DEFAULT_PROMPTS];
  savePromptsToStorage();
  renderSidebar();
  selectDefaultPrompt();
}

// --- JQUERY UI Style alert/confirm custom overrides ---
function showAlert(title, message) {
  return new Promise((resolve) => {
    document.getElementById('jquery-alert-title').innerHTML = `<i class="glyphicon glyphicon-warning-sign" style="color: #f39c12;"></i> ${escapeHTML(title)}`;
    document.getElementById('jquery-alert-message').textContent = message;
    
    openModal('jquery-alert-dialog');
    
    function closeAndResolve() {
      closeModal('jquery-alert-dialog');
      resolve();
      cleanup();
    }
    
    function cleanup() {
      document.getElementById('jquery-alert-ok-btn').removeEventListener('click', closeAndResolve);
      document.getElementById('jquery-alert-close-x').removeEventListener('click', closeAndResolve);
    }
    
    document.getElementById('jquery-alert-ok-btn').addEventListener('click', closeAndResolve);
    document.getElementById('jquery-alert-close-x').addEventListener('click', closeAndResolve);
  });
}

function showConfirm(title, message) {
  return new Promise((resolve) => {
    document.getElementById('jquery-confirm-title').innerHTML = `<i class="glyphicon glyphicon-question-sign" style="color: #3498db;"></i> ${escapeHTML(title)}`;
    document.getElementById('jquery-confirm-message').textContent = message;
    
    openModal('jquery-confirm-dialog');
    
    function handleOk() {
      closeModal('jquery-confirm-dialog');
      resolve(true);
      cleanup();
    }
    
    function handleCancel() {
      closeModal('jquery-confirm-dialog');
      resolve(false);
      cleanup();
    }
    
    function cleanup() {
      document.getElementById('jquery-confirm-ok-btn').removeEventListener('click', handleOk);
      document.getElementById('jquery-confirm-cancel-btn').removeEventListener('click', handleCancel);
      document.getElementById('jquery-confirm-close-x').removeEventListener('click', handleCancel);
    }
    
    document.getElementById('jquery-confirm-ok-btn').addEventListener('click', handleOk);
    document.getElementById('jquery-confirm-cancel-btn').addEventListener('click', handleCancel);
    document.getElementById('jquery-confirm-close-x').addEventListener('click', handleCancel);
  });
}

// --- Window & Modal Controls ---
function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add('active');
  }
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal && modal.classList.contains('active')) {
    modal.classList.add('closing');
    setTimeout(() => {
      modal.classList.remove('active');
      modal.classList.remove('closing');
    }, 150);
  }
}

function switchSettingsTab(tabId) {
  // Toggle buttons active class
  document.querySelectorAll('[data-settings-tab]').forEach(btn => {
    btn.classList.toggle('active', btn.getAttribute('data-settings-tab') === tabId);
  });

  // Toggle tab contents
  document.querySelectorAll('.settings-tab-pane').forEach(pane => {
    pane.classList.toggle('active', pane.id === tabId);
  });
}


// --- Event Listeners Setup ---
function setupEventListeners() {
  // Sidebar Search
  document.getElementById('search-box').addEventListener('input', (e) => {
    currentSearchQuery = e.target.value;
    
    // Hide categories container if search box is not empty
    const catGroup = document.getElementById('categories-filter-group');
    if (catGroup) {
      if (currentSearchQuery.trim() !== '') {
        catGroup.style.display = 'none';
      } else {
        catGroup.style.display = 'flex';
      }
    }
    
    renderSidebar();
  });

  // Sidebar Category Filter Buttons
  document.querySelectorAll('[data-category]').forEach(btn => {
    btn.addEventListener('click', () => {
      // Toggle active states
      document.querySelectorAll('[data-category]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      currentCategoryFilter = btn.getAttribute('data-category');
      renderSidebar();
    });
  });

  // Create Prompt Button (Sidebar)
  document.getElementById('add-prompt-btn').addEventListener('click', handleAddPrompt);

  // Workspace Actions
  document.getElementById('workspace-copy-btn').addEventListener('click', handleCopyCompiled);
  document.getElementById('workspace-delete-btn').addEventListener('click', handleDeletePrompt);
  document.getElementById('workspace-refine-btn').addEventListener('click', () => openModal('refine-modal'));
  
  // Workspace Tab buttons
  document.getElementById('tab-btn-playground').addEventListener('click', () => switchWorkspaceTab('playground'));
  document.getElementById('tab-btn-editor').addEventListener('click', () => switchWorkspaceTab('editor'));

  // Editor Form Submit / Cancel
  document.getElementById('prompt-editor-form').addEventListener('submit', (e) => {
    e.preventDefault();
    handleSavePromptForm();
  });


  
  document.getElementById('edit-cancel-btn').addEventListener('click', () => {
    // Revert form fields by selecting again
    if (activePromptId) {
      selectPrompt(activePromptId);
    }
  });

  // Modals Open Buttons
  document.getElementById('header-settings-btn').addEventListener('click', () => openModal('settings-modal'));
  document.getElementById('header-about-btn').addEventListener('click', () => openModal('about-modal'));

  // Modals Close Elements
  document.querySelectorAll('[data-close-modal]').forEach(el => {
    el.addEventListener('click', () => {
      const modalId = el.getAttribute('data-close-modal');
      closeModal(modalId);
    });
  });

  // Settings sub-tab navigation
  document.querySelectorAll('[data-settings-tab]').forEach(btn => {
    btn.addEventListener('click', () => {
      const tabId = btn.getAttribute('data-settings-tab');
      switchSettingsTab(tabId);
    });
  });

  // API settings inputs & visibility toggle
  const apiInput = document.getElementById('settings-api-key');
  const apiToggle = document.getElementById('toggle-key-visibility-btn');
  const apiToggleIcon = document.getElementById('key-visibility-icon');
  
  apiInput.addEventListener('change', (e) => {
    apiSettings.apiKey = e.target.value.trim();
    saveSettingsToStorage();
  });

  document.getElementById('settings-gemini-model').addEventListener('change', (e) => {
    apiSettings.model = e.target.value;
    saveSettingsToStorage();
  });

  apiToggle.addEventListener('click', () => {
    if (apiInput.type === 'password') {
      apiInput.type = 'text';
      apiToggleIcon.className = 'glyphicon glyphicon-eye-close';
    } else {
      apiInput.type = 'password';
      apiToggleIcon.className = 'glyphicon glyphicon-eye-open';
    }
  });

  // Test Connectivity button
  document.getElementById('test-connection-btn').addEventListener('click', testGeminiConnection);

  // Data Actions
  document.getElementById('data-export-btn').addEventListener('click', exportLibraryJSON);
  document.getElementById('data-import-input').addEventListener('change', importLibraryJSON);
  document.getElementById('data-reset-btn').addEventListener('click', resetLibraryToDefault);

  // Gemini AI Prompt Builder triggers
  document.getElementById('ai-builder-generate-btn').addEventListener('click', handleGeneratePromptAI);
  document.getElementById('ai-builder-accept-btn').addEventListener('click', handleAcceptGeneratedPrompt);

  // Refine active prompt submit
  document.getElementById('ai-refine-submit-btn').addEventListener('click', handleRefinePromptAI);

  // Close modals when clicking on background overlay
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) {
        closeModal(overlay.id);
      }
    });
  });

  // Escape key modal closer
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const activeModal = document.querySelector('.modal-overlay.active');
      if (activeModal) {
        closeModal(activeModal.id);
      }
    }
  });
}

// --- Utilities ---
function escapeHTML(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

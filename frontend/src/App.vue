<script setup lang="ts">
import { RouterView } from "vue-router";
</script>

<template>
  <RouterView />
</template>

<style>
:root {
  color-scheme: dark;

  /* House palette — the nine base tokens shared by every local web UI.
     Everything below is expressed in terms of these. */
  --bg: #111418;
  --panel: #1a1f26;
  --border: #2a3038;
  --text: #e8edf2;
  --muted: #8b95a3;
  --accent: #4f8cff;
  --ok: #38c172;
  --warn: #d08b5b;
  --err: #e55b5b;

  /* Core Backgrounds */
  --bg-primary: var(--bg);
  --bg-secondary: color-mix(in srgb, var(--bg) 50%, var(--panel));
  --bg-tertiary: var(--panel);
  --bg-quaternary: color-mix(in srgb, var(--panel) 80%, var(--border));

  /* Interactive Backgrounds */
  --bg-hover: color-mix(in srgb, var(--panel) 60%, var(--border));
  --bg-active: var(--border);
  --bg-selected: color-mix(in srgb, var(--accent) 20%, var(--panel));

  /* Text Colors */
  --text-primary: var(--text);
  --text-secondary: var(--muted);
  --text-muted: var(--muted);
  --text-inverse: var(--bg);
  --text-on-accent: #ffffff;

  /* Border Colors */
  --border-primary: var(--border);
  --border-secondary: var(--border);
  --border-accent: color-mix(in srgb, var(--border) 60%, var(--muted));

  /* Status Colors */
  --status-success: var(--ok);
  --status-success-bg: color-mix(in srgb, var(--ok) 12%, transparent);
  --status-success-border: color-mix(in srgb, var(--ok) 40%, transparent);

  --status-warning: var(--warn);
  --status-warning-bg: color-mix(in srgb, var(--warn) 12%, transparent);
  --status-warning-border: color-mix(in srgb, var(--warn) 40%, transparent);

  --status-error: var(--err);
  --status-error-bg: color-mix(in srgb, var(--err) 12%, transparent);
  --status-error-border: color-mix(in srgb, var(--err) 40%, transparent);

  /* Financial Colors (positive/negative values) */
  --financial-positive: var(--ok);
  --financial-negative: var(--err);
  --financial-neutral: var(--muted);

  /* Interactive Colors */
  --accent-primary: var(--accent);
  --accent-primary-hover: color-mix(in srgb, var(--accent) 88%, black);
  --accent-primary-active: color-mix(in srgb, var(--accent) 76%, black);

  --accent-secondary: var(--muted);
  --accent-secondary-hover: color-mix(in srgb, var(--muted) 85%, black);
  
  /* Spacing System */
  --spacing-xs: 0.25rem;
  --spacing-sm: 0.5rem;
  --spacing-md: 1rem;
  --spacing-lg: 1.5rem;
  --spacing-xl: 2rem;
  --spacing-2xl: 3rem;
  --spacing-3xl: 4rem;
  
  /* Typography */
  --font-size-xs: 0.75rem;
  --font-size-sm: 0.875rem;
  --font-size-base: 1rem;
  --font-size-lg: 1.125rem;
  --font-size-xl: 1.25rem;
  --font-size-2xl: 1.5rem;
  --font-size-3xl: 1.875rem;
  --font-size-4xl: 2.25rem;
  
  --font-weight-normal: 400;
  --font-weight-medium: 500;
  --font-weight-semibold: 600;
  --font-weight-bold: 700;
  
  --line-height-tight: 1.2;
  --line-height-normal: 1.5;
  --line-height-relaxed: 1.6;
  
  /* Border Radius */
  --radius-sm: 0.25rem;
  --radius-md: 0.375rem;
  --radius-lg: 0.5rem;
  --radius-xl: 1rem;
  
  /* Transitions */
  --transition-fast: 150ms ease-in-out;
  --transition-normal: 250ms ease-in-out;
  --transition-slow: 350ms ease-in-out;
  
  /* Shadows */
  --shadow-sm: 0 2px 4px rgba(0, 0, 0, 0.1);
  --shadow-md: 0 4px 8px rgba(0, 0, 0, 0.1);
  --shadow-lg: 0 8px 16px rgba(0, 0, 0, 0.1);
  --shadow-hover: 0 4px 12px rgba(0, 0, 0, 0.15);
  
  /* Component Spacing */
  --card-padding: var(--spacing-md);
  --card-gap: var(--spacing-sm);
  --section-gap: var(--spacing-lg);
  --element-gap: var(--spacing-sm);
  
  /* Grid System Variables */
  --grid-base: 8px;
  --grid-1: calc(var(--grid-base) * 1);  /* 8px */
  --grid-2: calc(var(--grid-base) * 2);  /* 16px */
  --grid-3: calc(var(--grid-base) * 3);  /* 24px */
  --grid-4: calc(var(--grid-base) * 4);  /* 32px */
  --grid-5: calc(var(--grid-base) * 5);  /* 40px */
  --grid-6: calc(var(--grid-base) * 6);  /* 48px */
  --grid-8: calc(var(--grid-base) * 8);  /* 64px */
  --grid-10: calc(var(--grid-base) * 10); /* 80px */
  
  /* Table Variables */
  --table-row-height: 2.5rem;
  --table-header-height: 3rem;
  --table-cell-padding: var(--spacing-sm) var(--spacing-md);
  --table-border: 1px solid var(--border-secondary);
  
  /* Metric Card Variables */
  --metric-card-padding: var(--spacing-lg);
  --metric-number-size: var(--font-size-3xl);
  --metric-label-size: var(--font-size-sm);
}

* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background-color: var(--bg-primary);
  color: var(--text-primary);
  min-height: 100vh;
}

#app {
  min-height: 100vh;
  background-color: var(--bg-primary);
}
</style>

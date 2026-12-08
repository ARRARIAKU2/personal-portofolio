#!/usr/bin/env python3
"""Generate comprehensive project documentation as .docx"""

from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from datetime import datetime

def add_heading_section(doc, title, level=1):
    """Add a heading with formatting"""
    heading = doc.add_heading(title, level=level)
    heading.alignment = WD_ALIGN_PARAGRAPH.LEFT
    return heading

def add_code_block(doc, text):
    """Add a code block with monospace font"""
    paragraph = doc.add_paragraph(text, style='List Bullet')
    for run in paragraph.runs:
        run.font.name = 'Courier New'
        run.font.size = Pt(9)

def create_documentation():
    """Create comprehensive project documentation"""
    doc = Document()

    # Title Page
    title = doc.add_heading('Personal Portfolio & Showcase Project', 0)
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER

    subtitle = doc.add_paragraph('Complete Technical Documentation')
    subtitle.alignment = WD_ALIGN_PARAGRAPH.CENTER
    subtitle_format = subtitle.runs[0]
    subtitle_format.font.size = Pt(14)
    subtitle_format.font.italic = True

    doc.add_paragraph(f'Generated: {datetime.now().strftime("%B %d, %Y at %H:%M:%S")}')
    doc.add_paragraph('Repository: lacakio/personal-portofolio')
    doc.add_page_break()

    # Table of Contents
    add_heading_section(doc, 'Table of Contents', 1)
    toc_items = [
        'Project Overview',
        'Technology Stack',
        'Project Structure',
        'Directory & File Organization',
        'Key Features',
        'Portfolio Projects',
        'API Routes & Backend',
        'State Management & Architecture',
        'Testing Strategy',
        'Environment Configuration',
        'Development Workflow',
        'Deployment Notes',
        'Dependencies & Versioning'
    ]
    for item in toc_items:
        doc.add_paragraph(item, style='List Bullet')
    doc.add_page_break()

    # Project Overview
    add_heading_section(doc, '1. Project Overview', 1)
    doc.add_paragraph(
        'This is a comprehensive Next.js 15 monorepo-style portfolio application '
        'showcasing three distinct portfolio/demo projects in one cohesive codebase. '
        'It demonstrates modern React 19 development patterns, advanced UI/UX techniques, '
        'and a full-featured CRM dashboard implementation.'
    )

    doc.add_heading('Purpose', level=2)
    doc.add_paragraph(
        'The project serves as a personal portfolio hub with three distinct use cases:'
    )
    purposes = [
        'Main Portfolio: Classic personal developer portfolio with smooth animations',
        'Portfolio-B: Modern agency/consultancy landing page',
        'Portfolio-A: Full-featured CRM dashboard showcasing complex state management',
        'Virtual Office: 3D interactive office simulation for immersive experience'
    ]
    for purpose in purposes:
        doc.add_paragraph(purpose, style='List Bullet')

    doc.add_heading('Project Stats', level=2)
    stats = [
        'Total Routes: 12+ main routes (3 portfolio projects + virtual office)',
        'Components: 100+ reusable components',
        'Features: CRM Dashboard, 3D Office, Real-time Analytics',
        'Framework: Next.js 15 (App Router)',
        'React Version: 19.0.0',
        'Language: TypeScript 5',
        'Styling: Tailwind CSS 4'
    ]
    for stat in stats:
        doc.add_paragraph(stat, style='List Bullet')

    doc.add_page_break()

    # Technology Stack
    add_heading_section(doc, '2. Technology Stack', 1)

    doc.add_heading('Core Framework & Runtime', level=2)
    tech_core = {
        'Next.js': '15.1.11 - React framework with App Router',
        'React': '19.0.0 - UI library',
        'React DOM': '19.0.0 - React rendering',
        'TypeScript': '5.x - Type safety'
    }
    for tech, desc in tech_core.items():
        doc.add_paragraph(f'{tech}: {desc}', style='List Bullet')

    doc.add_heading('Styling & UI', level=2)
    tech_ui = {
        'Tailwind CSS': '4.0.7 - Utility-first CSS',
        'Tailwind Merge': '3.6.0 - Utility merging',
        'Lucide React': '1.37.0 - Icon library',
        'Radix UI': '1.1.23 - Headless UI components',
        'Base UI': '1.7.0 - Unstyled components',
        'shadcn': '4.19.0 - Component framework',
        'tw-animate-css': '1.4.0 - Animation utilities',
        'Class Variance Authority': '0.7.1 - Component variants'
    }
    for tech, desc in tech_ui.items():
        doc.add_paragraph(f'{tech}: {desc}', style='List Bullet')

    doc.add_heading('Animation & Motion', level=2)
    tech_anim = {
        'Framer Motion': '13.1.1 - Advanced animations',
        'Motion': '12.4.7 - Alternative motion library',
        'React Type Animation': '3.2.0 - Typing effect'
    }
    for tech, desc in tech_anim.items():
        doc.add_paragraph(f'{tech}: {desc}', style='List Bullet')

    doc.add_heading('State Management & Data Fetching', level=2)
    tech_state = {
        'Zustand': 'Lightweight state management (Virtual Office)',
        '@tanstack/react-query': '5.102.8 - Server state management',
        '@tanstack/react-table': '8.21.3 - Headless table library',
        'React Hook Form': '7.86.0 - Form state management',
        'Zod': '4.5.2 - Schema validation'
    }
    for tech, desc in tech_state.items():
        doc.add_paragraph(f'{tech}: {desc}', style='List Bullet')

    doc.add_heading('3D & Graphics', level=2)
    tech_3d = [
        'React Three Fiber - R3F wrapper for Three.js',
        'Three.js - 3D graphics library',
        'Drei - R3F utilities and helpers'
    ]
    for tech in tech_3d:
        doc.add_paragraph(tech, style='List Bullet')

    doc.add_heading('Data Visualization & Tables', level=2)
    tech_viz = {
        'Recharts': '3.10.1 - React charting library',
        'React CountUp': '6.5.3 - Number animation'
    }
    for tech, desc in tech_viz.items():
        doc.add_paragraph(f'{tech}: {desc}', style='List Bullet')

    doc.add_heading('Drag & Drop', level=2)
    doc.add_paragraph('@dnd-kit/core: 6.3.1 - Drag and drop foundation', style='List Bullet')
    doc.add_paragraph('@dnd-kit/sortable: 10.0.0 - Sortable utilities', style='List Bullet')
    doc.add_paragraph('@dnd-kit/utilities: 3.2.2 - Helper utilities', style='List Bullet')

    doc.add_heading('HTTP & API', level=2)
    doc.add_paragraph('Axios: 1.20.0 - HTTP client', style='List Bullet')
    doc.add_paragraph('QSS: 3.0.0 - Query string parser', style='List Bullet')

    doc.add_heading('Development & Testing', level=2)
    tech_dev = {
        'Vitest': '4.1.11 - Unit test framework',
        'Playwright': '1.62.1 - E2E testing',
        '@testing-library/react': '16.3.3 - Component testing',
        '@testing-library/jest-dom': '7.0.1 - DOM matchers',
        'JSDOM': '29.1.1 - DOM implementation'
    }
    for tech, desc in tech_dev.items():
        doc.add_paragraph(f'{tech}: {desc}', style='List Bullet')

    doc.add_page_break()

    # Project Structure
    add_heading_section(doc, '3. Project Structure', 1)

    doc.add_heading('Root Level Files', level=2)
    root_files = {
        'package.json': 'Dependencies and scripts',
        'tsconfig.json': 'TypeScript configuration',
        'next.config.js': 'Next.js configuration',
        'tailwind.config.ts': 'Tailwind CSS configuration',
        'postcss.config.mjs': 'PostCSS configuration',
        'vitest.config.ts': 'Vitest configuration',
        'vitest.setup.ts': 'Vitest setup file',
        'playwright.config.ts': 'Playwright E2E configuration',
        '.env.local': 'Environment variables (development)',
        '.gitignore': 'Git ignore rules'
    }
    for file, desc in root_files.items():
        doc.add_paragraph(f'{file}: {desc}', style='List Bullet')

    doc.add_heading('Source Directory (src/)', level=2)
    doc.add_paragraph(
        'The src/ directory follows a hybrid structure combining Next.js App Router conventions '
        'with feature-sliced architecture and organized utilities.'
    )

    doc.add_page_break()

    # Directory Structure
    add_heading_section(doc, '4. Directory & File Organization', 1)

    doc.add_heading('src/app - Next.js Routes', level=2)
    doc.add_paragraph('Contains all page routes following Next.js 15 App Router structure:', style='List Bullet')

    app_dirs = {
        '(home)/': 'Main personal portfolio landing page - Atomic design pattern',
        'portofolio-a/': 'Full CRM dashboard - Login, Dashboard, Leads, Deals, Contacts, Tasks, Team, Audit, Settings',
        'portofolio-b/': 'Agency/marketing landing page',
        'api/': 'API routes for server-side functions',
        'layout.tsx': 'Root layout component',
        'page.tsx': 'Home page entry'
    }
    for dir_name, desc in app_dirs.items():
        p = doc.add_paragraph(f'{dir_name}', style='List Bullet')
        p.paragraph_format.left_indent = Inches(0.25)
        doc.add_paragraph(desc, style='List Number 2')

    doc.add_heading('src/app/(home) - Main Portfolio', level=3)
    home_structure = [
        'page.tsx - Home page entry',
        'components/organisms/ - Large composed sections',
        '  ├─ Navbar.tsx - Navigation bar',
        '  ├─ Header.tsx - Page header',
        '  ├─ Banner.tsx - Hero banner',
        '  ├─ About.tsx - About me section',
        '  ├─ Work.tsx - Work/experience section',
        '  ├─ Portofolio.tsx - Projects showcase',
        '  ├─ Rivals.tsx - Marvel Rivals stats integration',
        '  ├─ Contact.tsx - Contact form',
        '  └─ variant.tsx - Component variants'
    ]
    for item in home_structure:
        doc.add_paragraph(item, style='List Bullet')

    doc.add_heading('src/app/portofolio-a - CRM Dashboard', level=3)
    dashboard_structure = [
        'page.tsx - Root redirect to /portofolio-a/dashboard',
        'providers.tsx - Context providers (Auth, Theme, Toast)',
        'login/page.tsx - Login page',
        '(dashboard)/layout.tsx - Dashboard layout with sidebar/topbar',
        '(dashboard)/dashboard/page.tsx - Dashboard overview',
        '(dashboard)/leads/page.tsx - Leads management',
        '(dashboard)/deals/page.tsx - Deals/Kanban board',
        '(dashboard)/contacts/page.tsx - Contacts CRUD',
        '(dashboard)/tasks/page.tsx - Tasks management',
        '(dashboard)/team/page.tsx - Team view',
        '(dashboard)/audit/page.tsx - Audit logs',
        '(dashboard)/settings/page.tsx - Settings'
    ]
    for item in dashboard_structure:
        doc.add_paragraph(item, style='List Bullet')

    doc.add_heading('src/features - Business Logic & Views', level=2)
    doc.add_paragraph(
        'Feature-sliced architecture. Each feature is self-contained with components, hooks, data, and schemas.'
    )

    features_desc = {
        'features/portofolio-a/': 'CRM dashboard features',
        '  ├─ auth/': 'Authentication (LoginView, guards)',
        '  ├─ dashboard/': 'Dashboard overview (DashboardView, RevenueChart)',
        '  ├─ leads/': 'Leads management (schema, LeadsView, LeadForm)',
        '  ├─ deals/': 'Deals/Kanban (schema, DealsView, DealForm, KanbanBoard)',
        '  ├─ contacts/': 'Contacts (schema, ContactsView, ContactForm)',
        '  ├─ tasks/': 'Tasks (schema, TasksView, TaskForm)',
        '  ├─ team/': 'Team management (TeamView)',
        '  ├─ audit/': 'Audit logs (AuditView)',
        '  ├─ settings/': 'User settings (SettingsView)',
        '  └─ shared/': 'Shared labels and constants',
        'features/portofolio-b/': 'Agency landing features',
        '  ├─ hero/': 'Hero section (components, data)',
        '  ├─ about/': 'About section (components, data)',
        '  ├─ services/': 'Services section',
        '  ├─ portfolio/': 'Portfolio/projects showcase',
        '  ├─ process/': 'Process flow',
        '  ├─ testimonials/': 'Client testimonials',
        '  ├─ faq/': 'FAQ section',
        '  ├─ contact/': 'Contact form',
        '  ├─ cta/': 'Call-to-action',
        '  └─ shared/': 'Shared tokens, motion configs'
    }
    for dir_name, desc in features_desc.items():
        if dir_name.endswith('/') and not dir_name.startswith('  '):
            doc.add_paragraph(f'{dir_name}', style='List Bullet')
        else:
            doc.add_paragraph(f'{dir_name}', style='List Bullet')

    doc.add_heading('src/components - Reusable Components', level=2)
    components_desc = {
        'components/portofolio-a/ui/': 'CRM UI components (Button, Field, Card, Badge, Avatar, Modal, DataTable, etc.)',
        'components/portofolio-a/layout/': 'Layout components (AppShell, Sidebar, Topbar, ThemeToggle, RoleSwitcher)',
        'components/portofolio-b/ui/': 'Agency UI (Container, SectionHeading, Button, Kicker, Reveal, Accordion)',
        'components/portofolio-b/layout/': 'Agency layout (Navbar, Footer, Wordmark)',
        'components/ui/': 'Shared UI components'
    }
    for dir_name, desc in components_desc.items():
        doc.add_paragraph(f'{dir_name}: {desc}', style='List Bullet')

    doc.add_heading('src/lib - Utilities & Helpers', level=2)
    lib_desc = {
        'lib/portofolio-a/': 'CRM utilities (rbac, audit, format, csv, id, api, cn)',
        'lib/portofolio-b/': 'Agency utilities (cn for className)',
        'lib/__tests__/': 'Shared utility tests',
        'lib/mock-ai.ts': 'Mock AI fallback for virtual office'
    }
    for dir_name, desc in lib_desc.items():
        doc.add_paragraph(f'{dir_name}: {desc}', style='List Bullet')

    doc.add_heading('src/hooks - Custom React Hooks', level=2)
    hooks_desc = [
        'hooks/portofolio-a/use-permission.ts - Permission checking',
        'hooks/portofolio-a/use-audit-logger.ts - Audit logging',
        'hooks/portofolio-a/use-crm.ts - CRM data fetching'
    ]
    for hook in hooks_desc:
        doc.add_paragraph(hook, style='List Bullet')

    doc.add_heading('src/stores - State Management', level=2)
    stores_desc = [
        'stores/portofolio-a/auth-context.tsx - Authentication state',
        'stores/portofolio-a/theme-context.tsx - Theme state',
        'stores/portofolio-a/toast-context.tsx - Toast notifications',
        'stores/portofolio-a/db.ts - Mock database'
    ]
    for store in stores_desc:
        doc.add_paragraph(store, style='List Bullet')

    doc.add_heading('src/types - TypeScript Definitions', level=2)
    doc.add_paragraph('types/portofolio-a/index.ts - CRM data types and interfaces', style='List Bullet')

    doc.add_heading('src/mocks - Mock Data', level=2)
    doc.add_paragraph('mocks/portofolio-a/data.ts - Mock CRM data for development', style='List Bullet')

    doc.add_heading('public/ - Static Assets', level=2)
    assets = [
        'bg.jpg, bg1.jpg - Background images',
        'favicon.ico - Favicon',
        'profile.jpg - Profile image',
        'next.svg, vercel.svg - Framework logos',
        'file.svg, globe.svg, window.svg - Icon SVGs'
    ]
    for asset in assets:
        doc.add_paragraph(asset, style='List Bullet')

    doc.add_heading('e2e/ - End-to-End Tests', level=2)
    doc.add_paragraph('portofolio-a.spec.ts - Playwright E2E tests for CRM dashboard', style='List Bullet')

    doc.add_page_break()

    # Key Features
    add_heading_section(doc, '5. Key Features', 1)

    doc.add_heading('Main Portfolio (/)', level=2)
    features_home = [
        'Smooth scroll navigation',
        'Hero banner with animations',
        'About section with rich content',
        'Work/Experience showcase',
        'Portfolio/Projects grid',
        'Live Marvel Rivals game statistics integration',
        'Contact form with validation',
        'Responsive design with Tailwind CSS'
    ]
    for feature in features_home:
        doc.add_paragraph(feature, style='List Bullet')

    doc.add_heading('Portfolio-B Agency Landing', level=2)
    features_b = [
        'Modern hero section',
        'Value proposition showcase',
        'Services listing',
        'Portfolio/Case studies',
        'Process explanation',
        'Client testimonials',
        'FAQ section with accordion',
        'CTA (Call-to-action) sections',
        'Contact form',
        'Footer navigation'
    ]
    for feature in features_b:
        doc.add_paragraph(feature, style='List Bullet')

    doc.add_heading('Portfolio-A CRM Dashboard', level=2)
    features_a = [
        'User authentication with role-based access control (RBAC)',
        'Dashboard with analytics and charts (Recharts)',
        'Leads management with filtering',
        'Deals management with Kanban board',
        'Contacts CRUD operations',
        'Tasks management',
        'Team member directory',
        'Audit logs with detailed action tracking',
        'User settings',
        'Theme toggle (light/dark)',
        'Role switcher for testing RBAC',
        'Responsive data tables',
        'Form validation with React Hook Form & Zod',
        'Toast notifications',
        'Drag-and-drop for Kanban'
    ]
    for feature in features_a:
        doc.add_paragraph(feature, style='List Bullet')

    doc.add_heading('Virtual Office (3D)', level=2)
    features_office = [
        '3D interactive office environment (React Three Fiber)',
        'Drag-and-drop furniture placement',
        'Developer-only editor mode',
        'JSON configuration for office layout',
        'AI chat integration (Anthropic)',
        'Mock AI fallback for offline work',
        'Workstation/avatar system',
        'Theme and environment configuration'
    ]
    for feature in features_office:
        doc.add_paragraph(feature, style='List Bullet')

    doc.add_page_break()

    # API Routes
    add_heading_section(doc, '6. API Routes & Backend', 1)

    doc.add_heading('Available Routes', level=2)
    routes = {
        'GET /api/rivals': 'Fetch Marvel Rivals stats from Discord API with hourly caching',
        'POST /api/portofolio-a/contacts': 'Create contact',
        'GET /api/portofolio-a/contacts': 'List contacts',
        'PUT /api/portofolio-a/contacts/:id': 'Update contact',
        'DELETE /api/portofolio-a/contacts/:id': 'Delete contact',
        'Similar patterns': 'For leads, deals, tasks, team, audit, settings'
    }
    for route, desc in routes.items():
        doc.add_paragraph(f'{route}: {desc}', style='List Bullet')

    doc.add_heading('Key Implementation Details', level=2)
    doc.add_paragraph('API Caching:', style='List Number')
    doc.add_paragraph('Rivals endpoint uses ISR (Incremental Static Revalidation) with 3600s revalidate time', style='List Bullet 2')

    doc.add_paragraph('Error Handling:', style='List Number')
    doc.add_paragraph('All routes include fallback responses for graceful degradation', style='List Bullet 2')

    doc.add_paragraph('Security:', style='List Number')
    doc.add_paragraph('Sensitive tokens (Discord user token) stored in .env.local (server-side only)', style='List Bullet 2')
    doc.add_paragraph('No secrets committed to git', style='List Bullet 2')

    doc.add_heading('Mock Database', level=2)
    doc.add_paragraph(
        'CRM dashboard uses a mock database (mocks/portofolio-a/data.ts) for development. '
        'Data is stored in memory and resets on page reload.'
    )

    doc.add_page_break()

    # State Management
    add_heading_section(doc, '7. State Management & Architecture', 1)

    doc.add_heading('CRM Dashboard (Portfolio-A)', level=2)
    doc.add_paragraph('React Context API:', style='List Number')
    contexts = [
        'AuthContext - User authentication and role-based access',
        'ThemeContext - Light/dark mode toggle',
        'ToastContext - Notification system'
    ]
    for context in contexts:
        doc.add_paragraph(context, style='List Bullet')

    doc.add_paragraph('Data Fetching:', style='List Number')
    doc.add_paragraph('TanStack Query (@tanstack/react-query) for server state caching', style='List Bullet')
    doc.add_paragraph('Axios for HTTP requests', style='List Bullet')

    doc.add_paragraph('Form Management:', style='List Number')
    doc.add_paragraph('React Hook Form for efficient form state', style='List Bullet')
    doc.add_paragraph('Zod for schema validation', style='List Bullet')

    doc.add_paragraph('Table Management:', style='List Number')
    doc.add_paragraph('TanStack Table for column management, sorting, filtering', style='List Bullet')

    doc.add_heading('Virtual Office', level=2)
    doc.add_paragraph(
        'Zustand store for 3D scene state management. Lightweight and performant for interactive 3D environments.'
    )

    doc.add_heading('Agency Landing (Portfolio-B)', level=2)
    doc.add_paragraph(
        'Primarily static with motion animations via Framer Motion. Minimal state needed, mostly configuration-driven.'
    )

    doc.add_page_break()

    # Testing
    add_heading_section(doc, '8. Testing Strategy', 1)

    doc.add_heading('Unit Tests (Vitest)', level=2)
    tests = {
        'src/lib/portofolio-a/__tests__/rbac.test.ts': 'Role-based access control logic',
        'src/lib/portofolio-a/__tests__/audit.test.ts': 'Audit logging logic',
        'src/lib/__tests__/rivals.test.ts': 'Rivals data transformation',
        'src/components/portofolio-a/ui/__tests__/DataTable.test.tsx': 'DataTable component'
    }
    for test_file, desc in tests.items():
        doc.add_paragraph(f'{test_file}', style='List Bullet')
        doc.add_paragraph(f'Tests: {desc}', style='List Bullet 2')

    doc.add_heading('E2E Tests (Playwright)', level=2)
    doc.add_paragraph('e2e/portofolio-a.spec.ts - End-to-end scenarios for CRM dashboard', style='List Bullet')
    e2e_tests = [
        'User login/logout flow',
        'Navigation between dashboard sections',
        'CRUD operations on contacts/leads/deals',
        'Kanban board interactions',
        'Role-based access verification'
    ]
    for test in e2e_tests:
        doc.add_paragraph(test, style='List Bullet 2')

    doc.add_heading('Running Tests', level=2)
    commands = {
        'npm run test': 'Run unit tests once',
        'npm run test:watch': 'Run tests in watch mode',
        'npm run test:e2e': 'Run Playwright E2E tests',
        'npm run typecheck': 'TypeScript type checking'
    }
    for cmd, desc in commands.items():
        doc.add_paragraph(f'{cmd} - {desc}', style='List Bullet')

    doc.add_page_break()

    # Environment
    add_heading_section(doc, '9. Environment Configuration', 1)

    doc.add_heading('.env.local Variables', level=2)
    env_vars = {
        'DISCORD_USER_TOKEN': 'Discord user token for Marvel Rivals stats (server-side only)',
        'ANTHROPIC_API_KEY': 'Anthropic API key for virtual office AI chat',
        'ANTHROPIC_BASE_URL': 'Anthropic API base URL (defaults to api.anthropic.com)',
        'ANTHROPIC_MODEL': 'Anthropic model ID (defaults to claude-opus-4-8)'
    }
    for var_name, desc in env_vars.items():
        doc.add_paragraph(f'{var_name}: {desc}', style='List Bullet')

    doc.add_heading('Environment Features', level=2)
    doc.add_paragraph('Virtual Office Editor:', style='List Number')
    doc.add_paragraph('Dev-only editor mode accessible in development', style='List Bullet 2')
    doc.add_paragraph('Disabled in production builds', style='List Bullet 2')

    doc.add_paragraph('Mock AI Fallback:', style='List Number')
    doc.add_paragraph('Automatic fallback to mock AI if API key missing or request fails', style='List Bullet 2')

    doc.add_page_break()

    # Development Workflow
    add_heading_section(doc, '10. Development Workflow', 1)

    doc.add_heading('Getting Started', level=2)
    startup_steps = [
        'Clone repository: git clone https://github.com/lacakio/personal-portofolio.git',
        'Install dependencies: npm install',
        'Copy .env.example to .env.local and add required tokens',
        'Start dev server: npx next dev (use webpack, not turbopack)',
        'Open http://localhost:3000 in browser'
    ]
    for i, step in enumerate(startup_steps, 1):
        doc.add_paragraph(f'{step}', style='List Number')

    doc.add_heading('Build Commands', level=2)
    build_cmds = {
        'npm run dev': 'Start development server (webpack)',
        'npx next dev': 'Alternative development command',
        'npm run build': 'Production build',
        'npm run start': 'Start production server',
        'npm run lint': 'Run ESLint',
        'npm run typecheck': 'TypeScript type checking'
    }
    for cmd, desc in build_cmds.items():
        doc.add_paragraph(f'{cmd}: {desc}', style='List Bullet')

    doc.add_heading('Known Issues', level=2)
    doc.add_paragraph('Turbopack Issues:', style='List Number')
    doc.add_paragraph('npm run dev (turbopack) causes 500 errors on all pages', style='List Bullet 2')
    doc.add_paragraph('Workaround: Use npx next dev (webpack) for local development', style='List Bullet 2')

    doc.add_page_break()

    # Deployment
    add_heading_section(doc, '11. Deployment Notes', 1)

    doc.add_heading('Build Process', level=2)
    doc.add_paragraph('Standard Next.js static/hybrid build with ISR support', style='List Bullet')
    doc.add_paragraph('Output: .next/ directory', style='List Bullet')

    doc.add_heading('Environment for Production', level=2)
    prod_env = [
        'DISCORD_USER_TOKEN - Marvel Rivals stats fetching',
        'ANTHROPIC_API_KEY - Virtual office AI',
        'ANTHROPIC_BASE_URL - (optional) Custom Anthropic endpoint',
        'ANTHROPIC_MODEL - (optional) Custom model ID'
    ]
    for env in prod_env:
        doc.add_paragraph(env, style='List Bullet')

    doc.add_heading('Virtual Office in Production', level=2)
    doc.add_paragraph('Editor mode is automatically disabled', style='List Bullet')
    doc.add_paragraph('Configuration is read-only from JSON files', style='List Bullet')
    doc.add_paragraph('Save routes (POST) return 403 Forbidden', style='List Bullet')

    doc.add_heading('Hosting Platforms', level=2)
    doc.add_paragraph(
        'This is a standard Next.js 15 app and can be deployed to any platform supporting Node.js: '
        'Vercel (recommended), Netlify, AWS Amplify, Digital Ocean, Heroku, self-hosted, etc.'
    )

    doc.add_page_break()

    # Dependencies
    add_heading_section(doc, '12. Dependencies & Versioning', 1)

    doc.add_heading('Production Dependencies (26 packages)', level=2)
    doc.add_paragraph('See package.json for complete list with pinned versions')

    doc.add_heading('Dev Dependencies (9 packages)', level=2)
    doc.add_paragraph('Testing, type checking, and build tooling', style='List Bullet')

    doc.add_heading('Key Versions', level=2)
    versions = {
        'Node.js': '18.x or higher recommended',
        'npm': '9.x or higher',
        'Next.js': '15.1.11 (latest stable)',
        'React': '19.0.0 (latest)',
        'TypeScript': '5.x'
    }
    for tech, version in versions.items():
        doc.add_paragraph(f'{tech}: {version}', style='List Bullet')

    doc.add_heading('Version Strategy', level=2)
    doc.add_paragraph('All dependencies use pinned versions (not ranges) for reproducibility')
    doc.add_paragraph('Regular updates via npm audit and dependency scanning')

    doc.add_page_break()

    # Architecture Diagram
    add_heading_section(doc, '13. Project Architecture Overview', 1)

    doc.add_heading('High-Level Structure', level=2)
    doc.add_paragraph(
        'The project uses a hybrid architecture combining Next.js App Router conventions with feature-sliced design patterns:'
    )

    arch_layers = {
        'App Router (src/app/)': 'File-based routing, pages, layouts, API routes',
        'Features (src/features/)': 'Business logic, views, forms, hooks, schemas per feature',
        'Components (src/components/)': 'Reusable UI components organized by portfolio',
        'Lib (src/lib/)': 'Utility functions, helpers, formatters',
        'Stores (src/stores/)': 'React Context for state management',
        'Hooks (src/hooks/)': 'Custom React hooks for cross-cutting concerns'
    }
    for layer, desc in arch_layers.items():
        doc.add_paragraph(f'{layer}: {desc}', style='List Bullet')

    doc.add_heading('Data Flow', level=2)
    doc.add_paragraph('Request Flow:', style='List Number')
    doc.add_paragraph('User Action → React Component → Context/Query → API Route → External API/DB → Response', style='List Bullet 2')

    doc.add_paragraph('State Flow:', style='List Number')
    doc.add_paragraph('User Input → Form State (React Hook Form) → Validation (Zod) → Submit → API → Query Invalidation → UI Update', style='List Bullet 2')

    doc.add_page_break()

    # Footer
    add_heading_section(doc, 'Project Information', 1)
    doc.add_paragraph(f'Documentation Generated: {datetime.now().strftime("%B %d, %Y at %H:%M:%S")}')
    doc.add_paragraph('Repository: lacakio/personal-portofolio')
    doc.add_paragraph('Branch: main')
    doc.add_paragraph('Git User: ARRARIAKU2')

    doc.add_paragraph()
    doc.add_paragraph(
        'This documentation is comprehensive and covers the entire project structure, technology stack, features, and deployment. '
        'For specific implementation details, refer to the source code files mentioned throughout this document.'
    )

    return doc

if __name__ == '__main__':
    doc = create_documentation()
    output_path = r'C:\Users\ALANA\Downloads\project_document.docx'
    doc.save(output_path)
    print(f'✓ Documentation generated successfully!')
    print(f'✓ Saved to: {output_path}')

# Design System

## Visual Direction

The interface should be minimalist, modern, and professional. It uses white surfaces over a very light blue page background, with blue reserved for primary actions and active navigation.

The initial palette is based on the master prompt and will be refined if actual reference images are provided.

## Color Tokens

| Token | Value | Use |
|---|---|---|
| `--color-page` | `#EAF1FB` | Page background |
| `--color-surface` | `#FFFFFF` | Cards and content surfaces |
| `--color-primary` | `#0370E5` | Buttons and active states |
| `--color-primary-hover` | `#005FC4` | Primary button hover |
| `--color-primary-soft` | `#EAF4FF` | Selected and informational areas |
| `--color-text` | `#1E1D1D` | Headings and body text |
| `--color-text-muted` | `#596575` | Secondary text |
| `--color-border` | `#DCE3EC` | Dividers and form borders |
| `--color-success` | `#18794E` | Approved status |
| `--color-warning` | `#8A5700` | Pending status |
| `--color-danger` | `#B42318` | Rejected/cancelled/destructive actions |
| `--focus-ring` | `0 0 0 0.2rem rgba(3, 112, 229, 0.28)` | Keyboard/input focus |
| `--radius-card` | `1rem` | Shared card/modal radius |
| `--shadow-card` | `0 0.75rem 2rem rgba(28, 54, 84, 0.08)` | Subtle surface elevation |

Custom CSS will define these as reusable variables; hardcoded repeated color values should be avoided.

## Typography

Use a system sans-serif font stack with restrained heading hierarchy. The initial implementation does not require an external font request.

## Layout

- Use a fixed or responsive top navigation for public and participant pages.
- Use a persistent sidebar for admin navigation on desktop and a compact horizontal navigation on smaller screens.
- Use the same sidebar structure for participant pages, with dashboard, event browsing, and registration history links.
- Present admin event results as a responsive image-backed card grid using the existing blue-and-white palette.
- Use a `1fr` mobile layout and two-column layouts on medium and larger screens.
- Keep content width limited to prevent overly long lines.
- Use 8/16/24/32-pixel spacing increments.
- Use moderate card radii and restrained shadows.
- Avoid excessive cards, gradients, glass effects, and decorative animation.

## Components

### Buttons

- Primary: blue background and white text.
- Secondary: white surface with a border.
- Destructive: red styling for cancellation and deletion.
- Disabled controls state that no action is currently available.

### Status Badges

Use text and color together:

- **Upcoming:** blue
- **Ongoing:** green or light blue
- **Completed:** neutral
- **Cancelled:** red
- **Pending:** amber
- **Approved:** green
- **Rejected:** red

### Forms

- Labels remain visible.
- Validation errors appear beside or below the relevant field.
- Required fields are clearly marked.
- Inputs use consistent heights and visible focus rings.
- Server-side validation messages remain concise and actionable.

### Alerts

Use alerts for success, warning, error, and informational outcomes. Alerts should not depend on color alone.

### Authentication forms

Use the shared white form surface with persistent labels, appropriate autocomplete attributes, inline server validation, and an announced form-level alert. Password fields allow password managers and paste; the visibility toggle exposes its state to assistive technology.
On desktop, the pale-blue introduction panel fills the full height of the auth card; on small screens it stacks above the form. Keep supporting copy brief and reserve helper text for requirements such as the minimum password length.

### Shared navigation and layout

The shared responsive navigation uses local Bootstrap assets and collapses on narrow screens. Authenticated users see their role and a CSRF-protected logout form. A skip link and visible keyboard focus are included across shared layouts.

## Responsive and Accessibility Rules

- Include the correct viewport meta tag.
- Test widths at 320, 375, 414, 768, 1024, and 1440 pixels.
- Avoid horizontal page overflow.
- Provide visible keyboard focus.
- Give icon-only buttons accessible names.
- Use native buttons for interactive filters and calendar controls.
- Respect `prefers-reduced-motion`.
- Preserve at least 4.5:1 text contrast.
- Use Bootstrap components and custom CSS without introducing a frontend framework.
- Serve Bootstrap CSS and JavaScript locally from the installed package rather than depending on a CDN.

## UI Guidance Disposition

The generic purple/orange system produced by the UI/UX skill is not suitable for this project because it conflicts with the supplied professional blue-and-white palette. The master prompt palette and existing reference conventions take priority. The skill guidance is applied for responsive behavior, visible focus, accessible labels, and restrained dashboard design.

## Reference Image Interpretation

The available references establish structure rather than branding or exact content.

### 01 - Event Details

- Use a prominent event image in the left column.
- Place registration availability and the primary registration action directly below the image.
- Put the event title, schedule, location, description, categories, and organizer in the right column.
- On mobile, collapse the two columns into one logical reading order.
- The supplied image uses a calm light interface with strong blue interaction, matching the requested visual direction.

### 02 - Event Grid

- Use a left navigation on desktop and a compact or collapsed navigation on mobile.
- Place search and filter controls above a responsive event card grid.
- Keep card image, title, date, location, capacity, and primary detail action consistent.
- Keep event cards compact and near-square, with a small thumbnail; ensure all details and actions remain visible at responsive widths.
- Use three columns on wide screens, two on tablet, and one on mobile.
- Use light neutral surfaces instead of the reference's dark navigation, because the master prompt specifies a blue-and-white application.

### 03 - Participant Calendar

- Use the participant sidebar in place of the top navigation and keep the calendar as the main content area.
- On wide screens, show selected event details in a right-hand panel; stack the panel below the calendar on smaller screens.
- Selecting an event in the calendar updates the details panel without navigating away; provide a full event details link in the panel.
- Use a calm calendar grid as the main schedule view.
- Use compact summary cards above the calendar.
- Keep month navigation and filter controls near the calendar heading.
- Registered events appear inside their date cells and as an agenda when relevant.
- A selected event may open a detail panel or navigate to the event details page.
- The reference's purple accents are not required; use primary blue for active calendar elements.

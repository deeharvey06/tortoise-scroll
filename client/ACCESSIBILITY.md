# Accessibility baseline

Accessibility is part of the Tortoise Scroll UI contract. New and changed
features should preserve the following baseline before they are considered
complete.

## Interaction requirements

- Every interactive control must be reachable and usable with a keyboard.
- Every icon-only control must have an accessible name and a visible focus
  state.
- Selected, expanded, pressed, disabled, loading, and error states must be
  communicated programmatically where applicable.
- Focus must remain predictable when dialogs, menus, drawers, tabs, or inline
  panels open and close.

## Forms and data

- Every input must have a visible or programmatic label.
- Validation errors must identify the affected field and explain how to fix it.
- Required fields and optional fields must be distinguishable without relying
  on color alone.
- Tables must have meaningful headers and an accessible label or caption.
- Financial meaning must not rely on color alone; text, signs, or labels must
  communicate profit, loss, direction, and status.

## Charts and data visualizations

- Charts must have an accessible name and a nearby non-visual summary or table.
- Empty, unavailable, and loading chart states must explain what happened and
  what the user can do next.

## Responsive and motion behavior

- Layouts must remain usable at mobile widths without clipped actions or
  forced desktop-sized controls.
- Horizontal scrolling is acceptable for genuinely wide data tables, but the
  scroll region must be discoverable and must not hide primary actions.
- Respect `prefers-reduced-motion`; do not make motion necessary to understand
  state changes.

## Validation expectations

For each UI change, run the narrowest relevant tests and a production build.
For shared components and major workflows, also verify:

1. Keyboard-only navigation.
2. Dark and light themes.
3. Loading, empty, error, and success states.
4. Mobile viewport behavior.
5. Screen-reader names and state announcements.

Automated tests should cover accessible names, roles, pressed/expanded state,
and keyboard behavior for new shared interactions. Shared financial and privacy
controls also run automated axe checks through
`src/accessibility/accessibility.test.jsx`.

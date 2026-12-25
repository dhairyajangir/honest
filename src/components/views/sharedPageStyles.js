import { css } from '../../assets/lit-core-2.7.4.min.js';

export const unifiedPageStyles = css`
    * {
        box-sizing: border-box;
        font-family: var(--font);
        cursor: default;
        user-select: none;
    }

    :host {
        display: block;
        height: 100%;
    }

    .unified-page {
        height: 100%;
        overflow-y: auto;
        padding: 28px 28px 44px;
        background: var(--bg-app);
    }

    .unified-wrap {
        width: 100%;
        max-width: 840px;
        margin: 0 auto;
        display: flex;
        flex-direction: column;
        gap: 18px;
        min-height: 100%;
    }

    .page-header {
        display: flex;
        flex-direction: column;
        gap: 4px;
    }

    .page-title {
        font-size: 20px;
        font-weight: 600;
        letter-spacing: -0.025em;
        line-height: 1.25;
        color: var(--text-primary);
    }

    .page-subtitle {
        color: var(--text-secondary);
        font-size: 13px;
        line-height: 1.5;
    }

    .surface {
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 12px;
        background: var(--bg-surface);
        padding: 18px 20px;
    }

    .surface-title {
        color: var(--text-primary);
        font-size: 13.5px;
        font-weight: 600;
        letter-spacing: -0.01em;
        margin-bottom: 12px;
    }

    .surface-subtitle {
        color: var(--text-muted);
        font-size: 12px;
        margin-bottom: 14px;
    }

    .form-grid {
        display: flex;
        flex-direction: column;
        gap: var(--space-sm);
    }

    .form-row {
        display: flex;
        flex-direction: column;
        gap: var(--space-sm);
    }

    .form-group {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--space-md);
    }

    .form-group.vertical {
        flex-direction: column;
        align-items: stretch;
    }

    .form-label {
        color: var(--text-secondary);
        font-size: var(--font-size-sm);
        white-space: nowrap;
        flex-shrink: 0;
    }

    .form-help {
        color: var(--text-muted);
        font-size: var(--font-size-xs);
        line-height: 1.4;
    }

    .control {
        width: 216px;
        background: var(--bg-elevated);
        color: var(--text-primary);
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 8px;
        padding: 8px 12px;
        font-size: 12.5px;
        font-weight: 500;
        transition:
            border-color 160ms ease,
            box-shadow 160ms ease;
    }

    .control:hover:not(:focus) {
        border-color: rgba(255, 255, 255, 0.16);
    }

    .control:focus {
        outline: none;
        border-color: var(--text-primary);
        box-shadow: none;
    }

    select.control {
        appearance: none;
        background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b6b6b' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e");
        background-position: right 8px center;
        background-repeat: no-repeat;
        background-size: 12px;
        padding-right: 28px;
        cursor: pointer;
    }

    textarea.control {
        width: 100%;
        min-height: 100px;
        resize: vertical;
        line-height: 1.45;
    }

    .chip {
        display: inline-flex;
        align-items: center;
        border-radius: var(--radius-sm);
        background: var(--bg-elevated);
        color: var(--text-secondary);
        padding: 2px 8px;
        font-size: var(--font-size-xs);
        font-family: var(--font-mono);
    }

    .pill {
        border: 1px solid var(--border);
        border-radius: 999px;
        padding: 2px 8px;
        font-size: var(--font-size-xs);
        color: var(--text-muted);
    }

    .muted {
        color: var(--text-muted);
    }

    .danger {
        color: var(--danger);
    }

    @media (max-width: 640px) {
        .unified-page {
            padding: var(--space-md);
        }
    }
`;

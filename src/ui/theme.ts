/** Solasta's dark palette, matching the admin app. Bright on dark also reads well outdoors. */
export const colors = {
  background: '#09131a',
  card: '#141c21',
  muted: '#222a30',
  border: '#2d3438',
  text: '#f5f1ea',
  textMuted: '#a19e98',
  primary: '#daa24f',
  primaryText: '#09131a',
  danger: '#ff6b5e',
  success: '#5ed39a',
  warning: '#f2c14e',
} as const

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const
export const radius = 12

/** Badge colors per status code. */
export function statusColor(status: string): string {
  switch (status) {
    case 'Approved':
    case 'Paid':
    case 'Completed':
      return colors.success
    case 'Held':
    case 'Pending':
    case 'Draft':
    case 'Submitted':
      return colors.warning
    case 'Rejected':
    case 'Void':
    case 'Canceled':
      return colors.danger
    default:
      return colors.primary
  }
}

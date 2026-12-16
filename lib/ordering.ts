/**
 * Master switch for taking online orders. Paused unless ONLINE_ORDERING is exactly "on", so a missing or
 * mistyped setting can never take an order the restaurant is not expecting. Read on the server only: the
 * customer layout passes the answer to the browser, and POST /api/orders refuses orders while paused.
 */
export function orderingPaused(): boolean {
  return process.env.ONLINE_ORDERING?.trim() !== "on";
}

export const PAUSED_TITLE = "Online ordering is paused for now.";
export const PAUSED_DETAIL = "You can still browse the menu. To order, please visit us at 6755 Hillcroft St, Houston.";

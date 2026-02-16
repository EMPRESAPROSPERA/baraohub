-- Migration: Drop Legacy View
-- Description: Removes the legacy 'vw_balances_by_length' from mod_stock schema as it is replaced by 'product_dimension_balances' and public views.

DROP VIEW IF EXISTS mod_stock.vw_balances_by_length;

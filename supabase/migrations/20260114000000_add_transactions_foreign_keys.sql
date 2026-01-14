-- Adiciona chaves estrangeiras que faltavam para permitir joins automáticos via PostgREST
ALTER TABLE mod_finance.transactions
ADD CONSTRAINT fk_transactions_chart_of_accounts
FOREIGN KEY (chart_account_id) REFERENCES mod_finance.chart_of_accounts(id) ON DELETE SET NULL,

ADD CONSTRAINT fk_transactions_cost_centers
FOREIGN KEY (cost_center_id) REFERENCES mod_finance.cost_centers(id) ON DELETE SET NULL,

ADD CONSTRAINT fk_transactions_payment_methods
FOREIGN KEY (payment_method_id) REFERENCES mod_finance.payment_methods(id) ON DELETE SET NULL,

ADD CONSTRAINT fk_transactions_bank_accounts
FOREIGN KEY (bank_account_id) REFERENCES mod_finance.bank_accounts(id) ON DELETE SET NULL;

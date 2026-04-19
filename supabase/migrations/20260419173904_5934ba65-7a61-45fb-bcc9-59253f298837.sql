UPDATE mod_production.orders 
SET status = 'finalizado', production_finished_at = now()
WHERE id = '22edfcb9-f793-4d3c-8ebd-389cfc323ba0';
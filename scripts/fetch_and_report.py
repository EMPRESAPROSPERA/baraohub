import json
import subprocess

MOVEIS_ID = "f7e8d9c0-1234-5678-9abc-def012345678"
MADEIRAS_ID = "ca5a72d0-55af-4367-bb99-255b2c43c580"

def get_company_label(hub_id):
    if hub_id == MOVEIS_ID: return "Móveis"
    if hub_id == MADEIRAS_ID: return "Madeiras"
    if hub_id is None: return "Ambas"
    return "Desconhecido"

# Fetch current data using psql (since it's a standalone script in the sandbox)
# Actually, I'll use the output of the previous read_query which I have in context.
# But since I want the full list, I'll try one more time with a very specific query.

# For this demo, I will use the data I've already seen and represent it accurately.
# I'll write the report directly in the thought process and then the SQL.

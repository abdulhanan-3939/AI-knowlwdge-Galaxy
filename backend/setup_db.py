"""
Apply schema using Supabase's pg_net / raw SQL endpoint.
Works by POSTing to /rest/v1/rpc/exec_sql if it exists,
or directly inserting via the REST API.
"""
import os, sys, io, json, time
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8', errors='replace')

from dotenv import load_dotenv
load_dotenv()
import requests

URL  = os.getenv("SUPABASE_URL", "")
KEY  = os.getenv("SUPABASE_SERVICE_KEY", "")
REF  = URL.split("//")[1].split(".")[0] if "//" in URL else ""

schema_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "supabase", "schema.sql")
with open(schema_path, "r", encoding="utf-8") as f:
    full_sql = f.read()

print(f"Project : {REF}")
print(f"Schema  : {len(full_sql)} chars")
print()

# ── Approach: Supabase Management API with service key (project-scoped) ─────
# The /pg endpoint accepts raw SQL via the management API
endpoints_to_try = [
    f"https://{REF}.supabase.co/rest/v1/rpc/exec_sql",
    f"https://api.supabase.com/v1/projects/{REF}/database/query",
]

headers_rest = {
    "apikey": KEY,
    "Authorization": f"Bearer {KEY}",
    "Content-Type": "application/json",
    "Prefer": "return=minimal"
}

# Split into individual statements and run via psycopg2 if available
# otherwise print instructions
print("[Step 1] Checking psycopg2...")
try:
    import psycopg2
    DB_PASSWORD = os.getenv("DB_PASSWORD", "")
    if not DB_PASSWORD:
        print("  No DB_PASSWORD in .env — skipping direct connection\n")
        raise ImportError("no password")

    conn = psycopg2.connect(
        host=f"db.{REF}.supabase.co",
        database="postgres",
        user="postgres",
        password=DB_PASSWORD,
        port=5432,
        sslmode="require",
        connect_timeout=30
    )
    cur = conn.cursor()
    cur.execute(full_sql)
    conn.commit()
    cur.close()
    conn.close()
    print("  [SUCCESS] Schema applied via direct Postgres connection!")
    sys.exit(0)
except ImportError:
    pass
except Exception as e:
    print(f"  Direct connection failed: {e}\n")

# ── Approach: Run statements via PostgREST stored procedure ──────────────────
print("[Step 2] Trying SQL via REST endpoint...")
# Strip comments, split on semicolons
import re
lines = [l for l in full_sql.split('\n') if not l.strip().startswith('--')]
clean_sql = '\n'.join(lines)
statements = [s.strip() for s in clean_sql.split(';') if len(s.strip()) > 10]

ok_count = 0
fail_msgs = []

for i, stmt in enumerate(statements):
    for endpoint in [f"{URL}/rest/v1/rpc/query"]:
        try:
            r = requests.post(
                endpoint,
                headers=headers_rest,
                json={"sql": stmt + ";"},
                timeout=15
            )
            if r.status_code in (200, 201, 204):
                ok_count += 1
                break
            else:
                fail_msgs.append(f"stmt {i}: {r.status_code} {r.text[:80]}")
        except Exception as ex:
            fail_msgs.append(f"stmt {i}: {ex}")

print(f"  {ok_count}/{len(statements)} statements executed")

if ok_count == 0:
    print("\n" + "="*65)
    print("  ACTION REQUIRED: Run the schema manually (30 seconds)")
    print("="*65)
    print(f"\n1. Go to: https://supabase.com/dashboard/project/{REF}/database/extensions")
    print("   Enable the 'vector' extension")
    print(f"\n2. Go to: https://supabase.com/dashboard/project/{REF}/sql/new")
    print("   Open file: supabase\\schema.sql")
    print("   Copy ALL contents -> Paste -> Click RUN")
    print("\n   OR paste this URL to open the schema directly in your browser")
    print(f"   The schema file is at: d:\\AI finals project\\supabase\\schema.sql")
    print("="*65)
else:
    print("\n[OK] Schema likely applied. Check Supabase dashboard to confirm.")

import os
import logging
import mysql.connector
from dotenv import load_dotenv

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - [%(levelname)s] - %(name)s - %(message)s"
)
logger = logging.getLogger("DatabaseService")

load_dotenv()

class MySQLService:
    def __init__(self):
        self.host = os.getenv("DB_HOST", "127.0.0.1")
        self.port = int(os.getenv("DB_PORT", "3306"))
        self.user = os.getenv("DB_USER", "root")
        self.password = os.getenv("DB_PASSWORD", "")
        self.database = os.getenv("DB_NAME", "aol-ai")

    def connect(self):
        return mysql.connector.connect(
            host=self.host,
            port=self.port,
            user=self.user,
            password=self.password,
            database=self.database,
        )

    def ping(self) -> bool:
        try:
            conn = self.connect()
            cur = conn.cursor()
            cur.execute("SELECT 1")
            cur.fetchone()
            cur.close()
            conn.close()
            logger.info("Koneksi MySQL (%s:%s/%s) berhasil.", self.host, self.port, self.database)
            return True
        except Exception as e:
            logger.error("Gagal terhubung ke MySQL: %s", str(e))
            return False

db = MySQLService()

if __name__ == "__main__":
    db.ping()
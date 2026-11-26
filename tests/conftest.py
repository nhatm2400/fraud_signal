import os
import tempfile

# Đặt trước khi import app để config đọc đúng giá trị test.
os.environ["DB_PATH"] = os.path.join(tempfile.mkdtemp(), "test.db")
os.environ["DEMO_ACCOUNTS"] = "judge1:pw1,judge2:pw2"
os.environ["LLM_PROVIDER"] = "offline"
os.environ["VIETQR_API_KEY"] = ""

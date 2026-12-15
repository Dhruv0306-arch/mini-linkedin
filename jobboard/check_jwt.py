import datetime as dt
import jwt

from app.core.config import ALGORITHM, SECRET_KEY
from app.core.security import create_access_token


def expect_error(label, exc, fn):
    try:
        fn()
    except exc:
        print(f"PASS  {label}")
    else:
        print(f"FAIL  {label}")


now = dt.datetime.now(dt.timezone.utc)
token = create_access_token(42)
print("PASS  token has 3 parts" if len(token.split(".")) == 3 else "FAIL  token parts")

payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
ok = payload["sub"] == "42" and "exp" in payload
print("PASS  payload round-trips" if ok else "FAIL  payload", payload)

expect_error("wrong secret rejected", jwt.InvalidSignatureError,
             lambda: jwt.decode(token, "x" * 64, algorithms=[ALGORITHM]))

expired = jwt.encode({"sub": "42", "exp": now - dt.timedelta(seconds=5)}, SECRET_KEY, algorithm=ALGORITHM)
expect_error("expired token rejected", jwt.ExpiredSignatureError,
             lambda: jwt.decode(expired, SECRET_KEY, algorithms=[ALGORITHM]))

unsigned = jwt.encode({"sub": "1", "exp": now + dt.timedelta(hours=1)}, None, algorithm="none")
expect_error("alg=none forgery rejected", jwt.InvalidTokenError,
             lambda: jwt.decode(unsigned, SECRET_KEY, algorithms=[ALGORITHM]))

no_exp = jwt.encode({"sub": "42"}, SECRET_KEY, algorithm=ALGORITHM)
expect_error("token without exp rejected", jwt.MissingRequiredClaimError,
             lambda: jwt.decode(no_exp, SECRET_KEY, algorithms=[ALGORITHM],
                                options={"require": ["exp", "sub"]}))
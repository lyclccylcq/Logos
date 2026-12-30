FROM python:3.12-slim
WORKDIR /example
COPY lab.py service.py ./
USER 10001:10001
CMD ["python", "-B", "service.py", "--container"]

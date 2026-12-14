FROM python:3.12-slim
WORKDIR /app
COPY assets ./assets
COPY *.js *.css index.html server.py ./
ENV PORT=8080 HARBOR_HEADLESS=1
EXPOSE 8080
USER 65534
CMD ["python","server.py"]

FROM node:24-alpine
WORKDIR /app
# Inisialisasi awal karena folder masih kosong
RUN npm init -y && npm install next react react-dom
EXPOSE 3000
CMD ["npx", "next", "dev", "-p", "3000"]
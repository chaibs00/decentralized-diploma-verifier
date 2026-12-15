FROM node:22-slim

# Bun installs the packages; Node runs Vite
RUN npm install -g bun

WORKDIR /app

# Install dependencies first (cached unless these 3 files change)
COPY package.json bun.lock bunfig.toml ./
RUN bun install --frozen-lockfile

# Copy the rest of the code
COPY . .

EXPOSE 5173

# 0.0.0.0 = reachable from outside the container; 5173 = port your backend CORS allows
CMD ["bun", "run", "dev", "--host", "0.0.0.0", "--port", "5173"]
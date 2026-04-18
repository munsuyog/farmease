FROM node:18

WORKDIR /app

# Install Python and build dependencies for TensorFlow
RUN apt-get update && apt-get install -y \
    python3 \
    python3-pip \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

COPY package*.json ./

RUN npm install --production

COPY . .

# Create uploads directory
RUN mkdir -p uploads

EXPOSE 3004

CMD ["npm", "start"]
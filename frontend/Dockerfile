FROM node:22-alpine AS build
WORKDIR /app
COPY package.json ./
RUN corepack enable && yarn install
COPY . ./
ARG VITE_API_URL=http://localhost:8080
ENV VITE_API_URL=$VITE_API_URL
RUN yarn build

FROM nginx:1.27-alpine
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80

FROM ubuntu:22.04

ENV DEBIAN_FRONTEND=noninteractive
ENV ANDROID_HOME=/opt/android-sdk
ENV ANDROID_SDK_ROOT=/opt/android-sdk
ENV PATH=$PATH:${ANDROID_HOME}/cmdline-tools/latest/bin:${ANDROID_HOME}/platform-tools:${ANDROID_HOME}/build-tools/34.0.0

# تثبيت الأدوات الأساسية و Java 17 و Node.js
RUN apt-get update && apt-get install -y --no-install-recommends \
    openjdk-17-jdk \
    curl \
    unzip \
    zip \
    git \
    ca-certificates \
    && curl -fsSL https://deb.nodesource.com/setup_20.x | bash - \
    && apt-get install -y --no-install-recommends nodejs \
    && rm -rf /var/lib/apt/lists/*

# تحميل وتثبيت Android Command Line Tools و SDK و Build-Tools
RUN mkdir -p ${ANDROID_HOME}/cmdline-tools \
    && curl -fsSL https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip -o /tmp/cmdline-tools.zip \
    && unzip -q /tmp/cmdline-tools.zip -d ${ANDROID_HOME}/cmdline-tools \
    && mv ${ANDROID_HOME}/cmdline-tools/cmdline-tools ${ANDROID_HOME}/cmdline-tools/latest \
    && rm /tmp/cmdline-tools.zip

RUN yes | sdkmanager --licenses \
    && sdkmanager "platform-tools" "platforms;android-34" "build-tools;34.0.0"

# إعداد مجلد العمل للخادم
WORKDIR /app

# نسخ ملفات الاعتماد وتثبيت حزم Node.js
COPY package*.json ./
RUN npm install --omit=dev

# نسخ بقية ملفات الخادم وقالب الأندرويد
COPY . .

# التأكد من صلاحيات Gradle Wrapper إذا كان موجوداً داخل قالب الأندرويد
RUN if [ -f "./android-template/gradlew" ]; then chmod +x ./android-template/gradlew; fi

# فتح المنفذ وتشغيل الخادم
EXPOSE 3000
CMD ["node", "server.js"]

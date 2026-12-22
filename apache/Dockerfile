FROM httpd:2.4-alpine

RUN apk add --no-cache openssl && \
    mkdir -p /usr/local/apache2/conf/ssl && \
    openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
      -keyout /usr/local/apache2/conf/ssl/server.key \
      -out /usr/local/apache2/conf/ssl/server.crt \
      -subj "/C=FR/ST=France/L=Paris/O=POC-CAP/CN=mondomaine.localhost" \
      -addext "subjectAltName=DNS:mondomaine.localhost,DNS:monadmin.localhost"

RUN sed -i \
    -e 's/^#\(LoadModule ssl_module modules\/mod_ssl.so\)/\1/' \
    -e 's/^#\(LoadModule socache_shmcb_module modules\/mod_socache_shmcb.so\)/\1/' \
    -e 's/^#\(LoadModule proxy_module modules\/mod_proxy.so\)/\1/' \
    -e 's/^#\(LoadModule proxy_http_module modules\/mod_proxy_http.so\)/\1/' \
    -e 's/^#\(LoadModule rewrite_module modules\/mod_rewrite.so\)/\1/' \
    -e 's/^#\(LoadModule headers_module modules\/mod_headers.so\)/\1/' \
    -e 's/^#\(LoadModule remoteip_module modules\/mod_remoteip.so\)/\1/' \    
    /usr/local/apache2/conf/httpd.conf

RUN echo "Listen 443" >> /usr/local/apache2/conf/httpd.conf && \
    echo "Include conf/extra/httpd-vhosts.conf" >> /usr/local/apache2/conf/httpd.conf

COPY httpd-vhosts.conf /usr/local/apache2/conf/extra/httpd-vhosts.conf

# Development Environment

1. Clone the repository and `cd` into the project root `./Admin` folder. Ensure with a `pwd` that you are in the project root.
2. Install backend (Node.js) dependencies and return to project root.

    ```bash
    cd backend && npm install && cd -
    ```

3. Install frontend (Angular) dependencies, then return to project root

    ```bash
    cd admin-ang && npm install && cd 
    ```

    ```bash
    If you get dependency conflicts, run:
    npm install --legacy-peer-deps
    ```

4. Open two different terminal shells, one for the frontend and one for the backend
5. Start the frontend. This will start an instance of the frontend at http://localhost:4000. Note that an `ng build` is not required for development. This command creates a `admin-ang/dist` folder that contains everything necessary to distribute and deploy the site. For example, when deploying to AWS, I'll use this folder to do so. For local development, it's not used.

    ```bash
    cd admin-ang
    ng serve
    ```

6. Create credentials and start the backend. Enter an email and password. It looks like all they're doing here is saving this to a local `.config.js` file that the site checks for authentication. It's nothing fancy. After running that, use those credentials which will get you in the site

    ```bash
    cd backend
    node createAuthConfig.js
    ```

7. Start the backend. Depending on what you want, either run the `indexDev.js` file which mocks some data, or the `index.js` file which attempts to use the real database. This starts an instance of the backend at http://localhost:8080

    ```bash
    node src/index<Dev>.js
    ```

8. Email Alerts note (demo vs real SMTP)

    - Demo mode (no SMTP credentials required): keep using
      ```bash
      node src/index.js
      ```
      and `Send Test Alert Now` will use simulated fallback if SMTP auth fails.

    - Real SMTP mode (required for actual email delivery):
      ```bash
      ALLOW_DEMO_EMAIL_FALLBACK=false \
      EMAIL_HOST=smtp.gmail.com \
      EMAIL_PORT=587 \
      EMAIL_SECURE=false \
      EMAIL_USER='your_sender@gmail.com' \
      EMAIL_PASS='your_16_char_app_password' \
      node src/index.js
      ```


# Production Environment
The current version of this code is deployed on MEAN-1 on AWS Lightsail at http://3.141.93.97:4200/

Here is how that is done

## Establishing an SSH connection (linux directions)
1. Contact Jacob Felknor to get a copy of the ssh key.
2. Once you have the key, paste its content into a indentity file. This is usually placed in `~/.ssh/<file_name>` (where `~` represents your home directory). I put mine in `~/.ssh/lightsail`. I'll use this notation in the rest of the documentation.
3. Next, change the permissions of this file to 400 (read only). This is a requirement to use the key with ssh.
    ```bash
    chmod 400 ~/.ssh/lightsail
    ```
4. Next, test the ssh connection
    ```bash
    ssh -i ~/.ssh/lightsail bitnami@3.141.93.97
    ```

## Frontend (Angular SPA)
1. Get a production build ready for deployment. This should be done on your development machine.
Make sure you're in `./Admin/admin-ang` when running this command
    ```bash
    ng build --prod
    ```
2. Copy the contents of the `./dist/admin-ang` directory to our Lightsail instance via ssh using `scp`. Make sure you're in `./Admin/admin-ang` when running this command
    ```bash
    scp -i ~/.ssh/lightsail ./dist/admin-ang/* bitnami@3.141.93.97:/home/bitnami/Admin/dist
    ```
3. The angular code is fronted by `nginx`. The admin frontend configuration file lives at `/etc/nginx/sites-available/admin_angular.conf`. It's a pretty simple file and includes what port to listen for connections and where to direct the traffic. When updating the code, you shouldn't have to edit this configuration file. `nginx` must be restarted however.
    ```bash
    sudo systemctl restart nginx.service
    ```
4. Done!


## Backend (Node.js Server)
Currently just running node in a tmux session in the background. This is technically not "production ready" but works in the meantime. See below for ideas on production ready version

### This still needs work. We should use nginx here and a systemd background service, not the dev server provided by node
Our backend server will run as a background service (and eventually `nginx` as well, although this isn't ready yet).
Create a `systemd` service file at `/lib/systemd/system/admin-backend.service`. This file defines the process `systemd` should kick off at boot. It can also manually be started, stopped, and restarted using `systemctl <start/stop/restart> admin-backend.service`.

Configuration file would live at `/etc/nginx/sites-available/admin_backend.conf`. It's config will be slightly more complicated (using a proxy pass to node).

## VPN
Our lightsail instance needs access to the vpn as well for connectivity within DigiClips network.

The configuration file lives at `/etc/openvpn/clientconfig.ovpn` and can be started with the following command
```bash
sudo openvpn --config /etc/openvpn/client2.ovpn
```

# YouTube Explanation
UAlbany's Spring 2024 Capstone group [made a video as a part of their curriculum](https://youtu.be/RAL1zDv5c-w) to explain the tools required for the administration website's development environment, and how to run the admin site. New students may find it helpful in setting up their own environments.

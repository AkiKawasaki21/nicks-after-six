import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';

export function launchChrome(){
  const executablePath = [
    process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser',chromium.executablePath()
  ].find(file => file && existsSync(file));
  if(!executablePath)throw new Error('Set CHROME_PATH to a Chrome or Chromium executable');
  return chromium.launch({executablePath,headless:true,args:['--enable-unsafe-swiftshader']});
}

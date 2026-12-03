import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { startDomTranslation } from './app/i18n/i18n';

bootstrapApplication(App, appConfig)
  .then(() => startDomTranslation())
  .catch((err) => console.error(err));

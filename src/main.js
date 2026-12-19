import { createApp } from 'vue';
import App from './App.vue';
import router from './router';
import PrimeVue from 'primevue/config';
import { definePreset } from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';
import ToastService from 'primevue/toastservice';

import Card from 'primevue/card';
import Button from 'primevue/button';
import InputText from 'primevue/inputtext';
import Textarea from 'primevue/textarea';
import Select from 'primevue/select';
import Toast from 'primevue/toast';
import Paginator from 'primevue/paginator';
import 'primeicons/primeicons.css';
import './assets/main.css';

// Preset theo màu EDUVERSE AI
const EduversePreset = definePreset(Aura, {
  semantic: {
    primary: {
      50: '{violet.50}',
      100: '{violet.100}',
      200: '{violet.200}',
      300: '{violet.300}',
      400: '{violet.400}',
      500: '#7656d6',
      600: '#6545c5',
      700: '#5839b3',
      800: '#4b2f9a',
      900: '#3e2680',
      950: '#2c1a5e'
    }
  }
});

const app = createApp(App);
app.use(PrimeVue, {
  theme: {
    preset: EduversePreset,
    options: {
      darkModeSelector: '.app-dark'
    }
  }
});
app.use(ToastService);
app.use(router);

app.component('Card', Card);
app.component('Button', Button);
app.component('InputText', InputText);
app.component('Textarea', Textarea);
app.component('Select', Select);
app.component('Toast', Toast);
app.component('Paginator', Paginator);

app.mount('#app');

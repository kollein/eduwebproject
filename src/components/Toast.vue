import { Toast } from 'primevue/toast';

export default {
  name: 'CustomToast',
  components: { Toast },
  props: ['value'],
  methods: {
    show() {
      this.$toast.add(this.value);
    }
  }
};
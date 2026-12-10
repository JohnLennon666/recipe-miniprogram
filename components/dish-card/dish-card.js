Component({
  properties: {
    dish: {
      type: Object,
      value: {}
    },
    selected: {
      type: Boolean,
      value: false
    },
    reason: {
      type: String,
      value: ''
    },
    cuisineImage: {
      type: String,
      value: ''
    },
    dishImage: {
      type: String,
      value: ''
    }
  },
  methods: {
    onDetail() {
      this.triggerEvent('detail', { id: this.data.dish.id })
    },
    onAdd() {
      this.triggerEvent('add', { id: this.data.dish.id, selected: this.data.selected })
    }
  }
})

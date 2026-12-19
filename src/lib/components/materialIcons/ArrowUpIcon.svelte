<script>
  export let dimension = '24';
  export let color = 'var(--icon-color)';
  export let disabledColor = 'var(--disabled-color)';
  export let opacity = '1';
  export let disabled = false;
  export let rotate = '0deg';
</script>

<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -960 960 960" width={dimension} height={dimension} fill={disabled ? disabledColor : color} {opacity} style:--rotate={rotate}>
  <path d="M320-120v-310H120l360-450 360 450H640v310H320Z" />
</svg>

<style>
  svg {
    transform: rotate(var(--rotate));
  }
</style>

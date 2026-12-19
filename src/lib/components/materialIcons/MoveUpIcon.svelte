<script>
  export let dimension = '24';
  export let color = 'var(--icon-color)';
  export let disabledColor = 'var(--disabled-color)';
  export let opacity = '1';
  export let disabled = false;
</script>

<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -960 960 960" width={dimension} height={dimension} fill={disabled ? disabledColor : color} {opacity}>
  <path
    d="M317-144q-124.37 0-210.19-86.16Q21-316.31 21-440q0-121 83.5-205.5T307-730l-79-77 52-52 169 169-169 169-52-52 84-84q-90 2-154 64.5T94-441q0 93.66 63.92 158.83Q221.83-217 315-217h124v73H317Zm202-376v-296h378v296H519Zm0 376v-296h378v296H519Zm73-73h232v-150H592v150Z"
  />
</svg>

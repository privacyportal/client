<script>
  export let dimension = '24';
  export let color = 'var(--border-color)';
  export let disabledColor = 'var(--disabled-color)';
  export let opacity = '1';
  export let disabled = false;
  export let mobile = undefined;
</script>

<svg xmlns="http://www.w3.org/2000/svg" class:mobile viewBox="0 0 48 48" width={dimension} height={dimension} fill={disabled ? disabledColor : color} {opacity}>
  <path
    d="M14,25.83H34V21.87H14v3.96ZM24,44.71q-4.27,0-8.05-1.62t-6.6-4.44T4.91,32.05T3.29,24q0-4.32 1.62-8.1T9.35,9.33T15.94,4.9t8.05-1.63q4.33,0 8.11,1.63t6.58,4.42t4.43,6.57T44.73,24q0,4.28-1.63,8.05t-4.43,6.59T32.1,43.09T24,44.71Zm-0-3.96q6.99,0 11.87-4.89T40.75,24q0-6.99-4.88-11.87T23.99,7.25q-6.95,0-11.84,4.88T7.25,24.01q0,6.95 4.89,11.84T24,40.75ZM24,24Z"
  />
</svg>

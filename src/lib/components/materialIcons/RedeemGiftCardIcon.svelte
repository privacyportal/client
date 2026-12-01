<script>
  export let dimension = '24';
  export let color = 'var(--icon-color)';
  export let disabledColor = 'var(--disabled-color)';
  export let opacity = '1';
  export let disabled = false;
</script>

<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width={dimension} height={dimension} fill={disabled ? disabledColor : color} {opacity}>
  <path
    d="M7,34.15V39H41V34.15H7ZM7,12h6.25q-0.25-0.45-0.4-1.13T12.7,9.65q0-2.35 1.65-4T18.3,4q1.55,0 2.85,0.77T23.2,6.75L24,8.05l0.85-1.3q0.8-1.25 2.05-2T29.6,4Q32,4 33.65,5.63T35.3,9.65q0,0.55-0.13,1.1T34.8,12H41q1.2,0 2.1,0.9T44,15V39q0,1.2-0.9,2.1T41,42H7q-1.2,0-2.1-0.9T4,39V15q0-1.2 0.9-2.1T7,12ZM7,28.8H41V15H28.55l5,6.95l-2.4,1.8L24,13.85l-7.15,9.9l-2.4-1.8l5-6.95H7V28.8ZM20.23,11.52Q21,10.75 21,9.65T20.23,7.77T18.35,7T16.48,7.77T15.7,9.65t0.78,1.88t1.88,0.77t1.88-0.77ZM29.6,12.3q1.15,0 1.93-0.77T32.3,9.65T31.53,7.77T29.6,7q-1.05,0-1.82,0.77T27,9.65t0.78,1.88T29.6,12.3Z"
  />
</svg>

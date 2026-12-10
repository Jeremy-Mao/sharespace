(function (global) {
  'use strict';

  function midnight(input) {
    return input.closest('.time-field').querySelector('[data-time-midnight]');
  }

  function read(input) {
    var checkbox = midnight(input);
    return checkbox && checkbox.checked ? '24:00' : input.value;
  }

  function synchronize(target) {
    if (!target.matches('[data-time-midnight]')) return target;
    var input = target.closest('.time-field').querySelector('input[type=time]');
    input.disabled = target.checked;
    return input;
  }

  function clear(input) {
    var checkbox = midnight(input);
    if (checkbox) checkbox.checked = false;
    input.disabled = false;
    input.value = '';
  }

  global.SSTimeFields = { read: read, synchronize: synchronize, clear: clear };
})(window);

# Локальная генерация пиксель-арта (ComfyUI)

Локальный аналог PixelLab: ComfyUI + SDXL + LoRA `pixel-art-xl`. Работает офлайн,
без подписок, на RTX 2070 SUPER (8 ГБ).

## Что установлено

| Что | Где |
|---|---|
| ComfyUI + venv (Python 3.11) | `tools/ComfyUI/` (в git не попадает) |
| Чекпойнт `DreamShaperXL_Turbo_v2_1.safetensors` | `tools/ComfyUI/models/checkpoints/` |
| LoRA `pixel-art-xl.safetensors` | `tools/ComfyUI/models/loras/` |
| Workflow | `scripts/pixel-workflow.json` |
| Пост-процесс | `scripts/pixelize.py` |
| CLI-обёртка | `scripts/gen-sprite.mjs` |

## Запуск

```powershell
npm run comfy                  # http://127.0.0.1:8188 — веб-интерфейс
```

В отдельном терминале:

```powershell
npm run gen:sprite -- --prompt "pixel art sprite of Alice, young woman, blonde hair, white dress, full body, front view" --out assets/sprites/alice.png --grid 32
```

Флаг `--` нужен, чтобы npm передал аргументы скрипту.

### Параметры `gen-sprite.mjs`

| Флаг | По умолчанию | Смысл |
|---|---|---|
| `--prompt` | — | описание спрайта |
| `--out` | `assets/sprites/sprite.png` | куда сохранить финальный PNG |
| `--grid` | `32` | логическая сетка (32×32, 48×48, …) |
| `--colors` | `16` | адаптивная палитра |
| `--palette` | — | фиксированная палитра: `#0d0b1a,#f2e9e4,#c9ada7` |
| `--bg` | `#ff00ff` | цвет фона для вырезания (хромакей) |
| `--outline` | `#120f1e` | обводка в 1 пиксель |
| `--scale` | `1` | апскейл экспорта целым множителем (nearest) |
| `--size` | `1024` | размер генерации |
| `--steps`, `--cfg` | `8`, `2` | turbo-режим; для обычного SDXL — 25–30 / 6–7 |
| `--seed` | случайный | воспроизводимость |
| `--keep-raw` | — | оставить сырой PNG рядом с финальным |
| `--url` | `http://127.0.0.1:8188` | адрес ComfyUI |

## Почему хромакей, а не прозрачность

Диффузия не умеет настоящую альфу. Поэтому спрайт генерируется на однотонном
маджента-фоне, а `pixelize.py` вырезает его по цвету с допуском, затем делает
nearest-даунскейл до сетки, квантует палитру и (опционально) рисует обводку.
Именно этот шаг превращает «псевдопиксель-арт» в настоящий.

## Ручной режим

`http://127.0.0.1:8188` → загрузить `scripts/pixel-workflow.json` (кнопка Load
в панели workflow) → менять промпт. Seed, шаги и LoRA-вес правятся там же.

Затем прогнать результат через пост-процесс:

```powershell
tools\ComfyUI\.venv\Scripts\python.exe scripts\pixelize.py raw.png assets\sprites\alice.png --grid 32 --colors 16 --bg "#ff00ff" --outline "#120f1e" --scale 4
```

## Ограничения и что делать

- **Анимация.** Локальный пайплайн даёт кадры, но не тайминги и не консистентность.
  Для ходьбы — генерировать первый кадр, дальше img2img по нему, либо рисовать руками.
- **Согласованность персонажа.** Один и тот же seed + подробное описание + LoRA.
  Для серии ассетов лучше обучить свой LoRA на 15–30 готовых спрайтах.
- **Текст и мелкие детали** на 32×32 не выживают. Крупные формы — да.
- **Лицензии.** `pixel-art-xl` — MIT. DreamShaper XL — CreativeML OpenRAIL++-M,
  коммерческое использование разрешено с ограничениями (не для запрещённого контента).
  Для продажи ассетов проверяй лицензию чекпойнта.

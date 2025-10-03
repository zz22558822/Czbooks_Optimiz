(async function() {
    'use strict';

	// 判斷瀏覽器
    const browserAPI = typeof browser !== 'undefined' ? browser : chrome;

    const storageGet = (key, defaultValue) => {
        return new Promise((resolve) => {
            // 獲取儲存的資料 (使用 browserAPI)
            browserAPI.storage.local.get({ [key]: defaultValue }, (result) => {
                // 新增錯誤檢查 (使用 browserAPI)
                if (browserAPI.runtime.lastError) {
                    console.error('Storage get error (possibly context invalidated):', browserAPI.runtime.lastError.message);
                    // 上下文失效時，返回預設值，避免拋出錯誤
                    resolve(defaultValue);
                    return;
                }
                resolve(result[key]);
            });
        });
    };

    const storageSet = (key, value) => {
        // 設定儲存的資料 (使用 browserAPI)
        browserAPI.storage.local.set({ [key]: value }, () => {
            // 新增錯誤檢查 (使用 browserAPI)
            if (browserAPI.runtime.lastError) {
                // 檢查到錯誤，只記錄不拋出，因為此時上下文可能已失效
                console.error('Storage set error (possibly context invalidated):', browserAPI.runtime.lastError.message);
            }
        });
    };

    const addStyle = (css) => {
        const style = document.createElement('style');
        style.type = 'text/css';
        style.textContent = css;
        (document.head || document.documentElement).appendChild(style);
    };

    // 隱藏左側欄
    const sidebar = document.querySelector('#chapter-sidebar');
    if (sidebar) {
        sidebar.style.display = 'none';
    }

    // 隱藏上方廣告
    const adsElement = document.querySelector('.ads');
    if (adsElement) {
        // 確保向上找到父級元素並隱藏
        const parentElement = adsElement.parentElement;
        if (parentElement) {
            parentElement.style.display = 'none';
        }
    }

    // 取得主要內容元素
    const chapterDetail = document.querySelector('.chapter-detail');
    const container = document.querySelector('.container');

    if (chapterDetail && container) {
        // 設定 .container 的寬度為 auto
        container.style.width = 'auto';

        // 新增寬度調整介面
        const createWidthControl = async () => {
            // 從儲存中取得上次的設定值，使用 await 處理非同步
            const savedValue = await storageGet('chapterWidthValue', 65);
            const savedUnit = await storageGet('chapterWidthUnit', 'percent');

            let isPercent = savedUnit === 'percent';

            // 設定初始寬度和置中
            let initialWidth;
            if (isPercent) {
                initialWidth = `${savedValue}%`;
            } else {
                initialWidth = `${savedValue}px`;
            }
            chapterDetail.style.width = initialWidth;
            chapterDetail.style.margin = '0 auto';

            // 寬度調整容器
            const controlContainer = document.createElement('div');
            controlContainer.id = 'width-control-container';
            document.body.appendChild(controlContainer);

            // 滑塊
            const slider = document.createElement('input');
            slider.type = 'range';
            slider.id = 'width-slider';
            slider.min = 30;
            slider.max = 100;

            // 計算滑塊的初始值
            let initialSliderValue = 65;
            if (isPercent) {
                initialSliderValue = savedValue;
            } else {
                // 如果單位是像素，計算出相對應的百分比作為滑塊的初始值
                const percentValue = (savedValue / window.innerWidth) * 100;
                initialSliderValue = Math.max(slider.min, Math.min(slider.max, percentValue));
            }
            slider.value = initialSliderValue;

            controlContainer.appendChild(slider);

            // 數值顯示
            const valueDisplay = document.createElement('span');
            valueDisplay.id = 'width-value-display';
            controlContainer.appendChild(valueDisplay);

            // 單位切換按鈕
            const unitButton = document.createElement('button');
            unitButton.id = 'unit-button';
            unitButton.textContent = isPercent ? '切換為 像素 (px)' : '切換為 百分比 (%)';
            controlContainer.appendChild(unitButton);

            // 更新顯示和樣式
            const updateWidth = () => {
                const value = slider.value;
                let currentWidth;

                if (isPercent) {
                    currentWidth = `${value}%`;
                    valueDisplay.textContent = `${value}%`;
                    storageSet('chapterWidthValue', parseInt(value));
                    storageSet('chapterWidthUnit', 'percent');
                } else {
                    // 計算像素值
                    const pxValue = Math.round(window.innerWidth * (value / 100));
                    currentWidth = `${pxValue}px`;
                    valueDisplay.textContent = `${pxValue}px`;
                    storageSet('chapterWidthValue', pxValue);
                    storageSet('chapterWidthUnit', 'px');
                }
                chapterDetail.style.width = currentWidth;
            };

            // 監聽滑塊變化
            slider.addEventListener('input', updateWidth);

            // 監聽單位切換
            unitButton.addEventListener('click', () => {
                isPercent = !isPercent;
                unitButton.textContent = isPercent ? '切換為 像素 (px)' : '切換為 百分比 (%)';
                updateWidth();
            });

            // 初始化設定值
            updateWidth();
        };

        // 增加寬度調整的CSS樣式
        addStyle(`
            /* 確保主要內容區塊可以置中 */
            .container {
                width: auto !important;
            }

            /* 讓主要內容區塊置中 */
            .chapter-detail {
                margin: 0 auto !important;
            }

            /* 寬度調整容器 */
            #width-control-container {
                position: fixed;
                top: 50%;
                right: 10px;
                transform: translateY(-50%);
                display: flex;
                flex-direction: column;
                align-items: center;
                gap: 10px;
                padding: 15px;
                border-radius: 8px;
                background-color: rgba(30, 30, 30, 0.8);
                backdrop-filter: blur(5px);
                z-index: 9999;
                color: #f0f0f0;
                font-family: Arial, sans-serif;
                border: 1px solid #444;
            }

            /* 滑塊樣式 */
            #width-slider {
                width: 150px;
                -webkit-appearance: none;
                height: 8px;
                background: #555;
                border-radius: 5px;
                outline: none;
                transition: background 0.2s;
            }
            #width-slider::-webkit-slider-thumb {
                -webkit-appearance: none;
                appearance: none;
                width: 20px;
                height: 20px;
                background: #007bff;
                border: 2px solid #fff;
                border-radius: 50%;
                cursor: pointer;
            }
            #width-slider::-moz-range-thumb {
                width: 20px;
                height: 20px;
                background: #007bff;
                border: 2px solid #fff;
                border-radius: 50%;
                cursor: pointer;
            }

            /* 數值顯示 */
            #width-value-display {
                font-size: 20px;
                font-weight: bold;
                color: #007bff;
            }

            /* 按鈕樣式 */
            #unit-button {
                background-color: #444;
                color: #fff;
                border: 1px solid #555;
                border-radius: 5px;
                padding: 5px 10px;
                cursor: pointer;
                font-size: 12px;
                transition: background-color 0.2s, border-color 0.2s;
            }
            #unit-button:hover {
                background-color: #555;
                border-color: #666;
            }
        `);

        // 在頁面加載後執行
        createWidthControl();
    }
})();
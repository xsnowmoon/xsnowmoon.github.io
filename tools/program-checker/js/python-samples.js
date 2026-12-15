window.GENGO_PY_SAMPLES = {
 "py1": {
  "label": "はじめの一歩",
  "items": [
   {
    "name": "最初のあいさつを表示",
    "code": "print('星空図書室へようこそ')"
   },
   {
    "name": "応援メッセージを表示",
    "code": "print('リコさん、今日も一歩ずつ進もう')"
   },
   {
    "name": "引用符の閉じ忘れ（エラーを探す）",
    "code": "print('パン屋の看板が光っている)"
   },
   {
    "name": "3行で自己紹介",
    "code": "print('青葉ミオ')\nprint('陶芸が趣味です')\nprint('休日は川沿いを散歩します')"
   },
   {
    "name": "コメント付きの自己紹介",
    "code": "\"\"\"\n陶芸サークルの紹介カード\n担当：青葉ミオ\n\"\"\"\n\n# 趣味と活動日を表示する\nprint('青葉ミオは土曜日に陶芸を楽しみます')\nprint('得意な作品は小さな湯のみです')"
   }
  ]
 },
 "py2": {
  "label": "表示と計算",
  "items": [
   {
    "name": "数をそのまま表示",
    "code": "print(7)\nprint(42)"
   },
   {
    "name": "足し算と引き算",
    "code": "print(8 + 5)\nprint(19 - 6)"
   },
   {
    "name": "文字列同士をつなぐ",
    "code": "print('12' + '34')"
   },
   {
    "name": "文字列の連結と繰り返し",
    "code": "print('朝の' + '市場へ出かけよう')\nprint('焼きたて' + 'ほかほか' * 2 + 'のパン')"
   },
   {
    "name": "改行と引用符",
    "code": "print('受付は9時からです会場は2階です')\nprint('受付は9時からです\\n会場は2階です')\nprint('案内板には\\'入口\\'と\\\"出口\\\"があります')"
   },
   {
    "name": "三重引用符で複数行",
    "code": "print('''朝市のお知らせ\n開場は8時です\n雨天でも開催します''')"
   },
   {
    "name": "前後に改行が入る文字列",
    "code": "print('''\n朝市のお知らせ\n開場は8時です\n雨天でも開催します\n''')"
   },
   {
    "name": "stripで前後の改行を除く",
    "code": "print('''\n朝市のお知らせ\n開場は8時です\n雨天でも開催します\n'''.strip())"
   },
   {
    "name": "円の直径と円周",
    "code": "print('半径5cmの円の直径は')\nprint(5 * 2)\nprint('円周の長さはおよそ')\nprint(5 * 2 * 3.14)"
   }
  ]
 },
 "py3": {
  "label": "変数と入力",
  "items": [
   {
    "name": "変数に名前と年齢を入れる",
    "code": "visitor_name = 'ミオ'\nyears = 31\nprint(visitor_name)\nprint(years)"
   },
   {
    "name": "変数を使って円周を求める",
    "code": "print('半径4cmの円の直径は')\nwidth_cm = 4 * 2\nprint(width_cm)\nprint('円周の長さはおよそ')\nprint(width_cm * 3.14)"
   },
   {
    "name": "変数の値を入れ替える",
    "code": "cup_count = 2\nprint('午前中に飲んだお茶は')\nprint(cup_count)\ncup_count = 4\nprint('夕方までの合計は')\nprint(cup_count)"
   },
   {
    "name": "複数の変数へ同時代入",
    "code": "member_name, member_age = 'リオ', 27\nprint(member_name)\nprint(member_age)"
   },
   {
    "name": "代入し忘れると値が増えない（エラーを探す）",
    "code": "plant_height = 18\nprint('今週の苗の高さは')\nprint(plant_height)\nplant_height + 2\nprint('来週は')\nprint(plant_height)\nplant_height + 2\nprint('再来週は')\nprint(plant_height)"
   },
   {
    "name": "代入して値を増やす",
    "code": "seedling_height = 11\nprint('今週の苗の高さは')\nprint(seedling_height)\nseedling_height = seedling_height + 3\nprint('来週は')\nprint(seedling_height)\nseedling_height = seedling_height + 3\nprint('再来週は')\nprint(seedling_height)"
   },
   {
    "name": "複合代入演算子",
    "code": "ticket_count = 6\nticket_count += 2\ntotal_fee = 1800\ntotal_fee *= 1.2\nprint(ticket_count)\nprint(total_fee)"
   },
   {
    "name": "入力した名前で挨拶する",
    "code": "guest_name = input('受付で使うお名前を教えてください：')\nprint(guest_name + 'さん、席へご案内します')"
   }
  ]
 },
 "py4": {
  "label": "型と変換",
  "items": [
   {
    "name": "文字列同士を割ろうとする（エラーを探す）",
    "code": "total_text = input('合計金額を数字で入れてください：')\npeople_text = input('人数を数字で入れてください：')\nshare = total_text / people_text\nprint('1人あたり' + share + '円です')"
   },
   {
    "name": "同じ変数に違う型を入れる",
    "code": "item = '手帳'\nprint(item)\nitem = 8\nprint(item)\nitem = 12.5\nprint(item)"
   },
   {
    "name": "データ型を調べる",
    "code": "reading_count = 15\nprint(type(reading_count))"
   },
   {
    "name": "入力結果の型を調べる",
    "code": "favorite_color = input('好きな色を教えてください：')\nprint(type(favorite_color))"
   },
   {
    "name": "int型とstr型へ変換する",
    "code": "decimal_value = 7.8\nwhole_number = int(decimal_value)\nprint(whole_number)\nprint(type(whole_number))\ntext_value = str(decimal_value)\nprint(text_value)\nprint(type(text_value))\nprint(text_value * 2)"
   },
   {
    "name": "数値と文字列をつなごうとする（エラーを探す）",
    "code": "bill_text = input('会計の合計を入れてください：')\nbill = int(bill_text)\nguest_text = input('参加人数を入れてください：')\nguests = int(guest_text)\nshare = int(bill / guests)\nprint('1人あたり' + share + '円です')"
   }
  ]
 },
 "py5": {
  "label": "文字列の組み立て",
  "items": [
   {
    "name": "文字列連結でプロフィール表示",
    "code": "member_name = '青葉ミオ'\nyears = 31\nshoe_size = 23.5\nprint(member_name + 'さんは' + str(years) + '歳で、靴のサイズは' + str(shoe_size) + 'cmです')"
   },
   {
    "name": "formatで選手紹介",
    "code": "player_name = 'リオ'\nuniform_number = 9\ngoal_count = 14\nprint('{}選手は背番号{}で、今季{}得点しています'.format(player_name, uniform_number, goal_count))"
   },
   {
    "name": "formatで割り勘を表示",
    "code": "meal_total = int(input('食事代の合計を入れてください：'))\ndiners = int(input('人数を入れてください：'))\nshare = int(meal_total / diners)\nprint('1人あたり{}円です'.format(share))"
   },
   {
    "name": "f文字列で畑の記録",
    "code": "gardener_name = 'ソラ'\nplot_area = 18.5\ncrop_count = 6\nprint(f'{gardener_name}さんの畑は{plot_area}平方メートルで、{crop_count}種類の野菜を育てています')"
   }
  ]
 },
 "py6": {
  "label": "リスト",
  "items": [
   {
    "name": "3つの得点の合計と平均",
    "code": "reading_score = 76\nmath_score = 84\nscience_score = 91\nscore_total = reading_score + math_score + science_score\nscore_average = score_total / 3\nprint(f'合計は{score_total}点です')\nprint(f'平均は{score_average}点です')"
   },
   {
    "name": "リストを表示する",
    "code": "volunteers = ['ミオ', 'リオ', 'ソラ']\nprint(volunteers)"
   },
   {
    "name": "リストの先頭を取り出す",
    "code": "volunteers = ['ミオ', 'リオ', 'ソラ']\nprint(volunteers[0])"
   },
   {
    "name": "範囲外の添字（エラーを探す）",
    "code": "volunteers = ['ミオ', 'リオ', 'ソラ']\nprint(volunteers[3])"
   },
   {
    "name": "添字を使って合計する",
    "code": "lap_times = [42, 39, 45]\ntotal_time = lap_times[0] + lap_times[1] + lap_times[2]\nprint(f'3周の合計は{total_time}秒です')"
   },
   {
    "name": "sumで合計する",
    "code": "page_counts = [18, 24, 21]\ntotal_pages = sum(page_counts)\nprint(f'読んだページは合計{total_pages}ページです')"
   },
   {
    "name": "sumとlenで平均する",
    "code": "rainfall = [12, 18, 9, 15]\ntotal_rain = sum(rainfall)\naverage_rain = total_rain / len(rainfall)\nprint(f'合計{total_rain}mm、平均{average_rain}mmです')"
   },
   {
    "name": "appendで要素を追加する",
    "code": "book_titles = ['海辺の地図', '星の手紙', '森の台所']\nbook_titles.append('雨上がりの駅')\nbook_titles.append('小さな灯台')\nbook_titles.append('風の郵便局')\nprint(book_titles)"
   },
   {
    "name": "removeで要素を削除する",
    "code": "ribbon_colors = ['赤', '青', '黄']\nribbon_colors.remove('青')\nprint(ribbon_colors)"
   },
   {
    "name": "要素を書き換える",
    "code": "menu_items = ['味噌汁', '焼き魚', 'サラダ']\nmenu_items[1] = '煮物'\nprint(menu_items)"
   },
   {
    "name": "スライスで一部を取り出す",
    "code": "shelf_numbers = [3, 6, 9, 12, 15]\nprint(shelf_numbers[1:4])\nprint(shelf_numbers[3:])\nprint(shelf_numbers[:2])"
   },
   {
    "name": "負の添字で末尾を参照する",
    "code": "temperatures = [18, 21, 24, 22]\nprint(temperatures[-1])\nprint(temperatures[-2])"
   }
  ]
 },
 "py7": {
  "label": "辞書とタプル",
  "items": [
   {
    "name": "辞書を表示する",
    "code": "fruit_stock = {'りんご': 14, 'みかん': 9, '梨': 6}\nprint(fruit_stock)"
   },
   {
    "name": "キーで値を取り出す",
    "code": "fruit_stock = {'りんご': 14, 'みかん': 9, '梨': 6}\nprint(fruit_stock['みかん'])"
   },
   {
    "name": "辞書へ追加と更新",
    "code": "fruit_stock = {'りんご': 14, 'みかん': 9, '梨': 6}\nfruit_stock['ぶどう'] = 11\nfruit_stock['梨'] = 8\nprint(fruit_stock)"
   },
   {
    "name": "辞書から項目を削除する",
    "code": "fruit_stock = {'りんご': 14, 'みかん': 9, '梨': 6}\ndel fruit_stock['梨']\nprint(fruit_stock)"
   },
   {
    "name": "タプルの基本",
    "code": "point_counts = (12, 18, 9)\nprint(point_counts)\nprint(point_counts[0])\nprint(f'要素数は{len(point_counts)}個です')\nprint(f'合計は{sum(point_counts)}点です')"
   },
   {
    "name": "タプルを書き換えようとする（エラーを探す）",
    "code": "seat_numbers = (4, 7, 9)\nseat_numbers[0] = 5"
   },
   {
    "name": "要素が1つのリストと辞書",
    "code": "waiting_names = ['ミオ']\nroom_capacity = {'工作室': 16}\nprint(waiting_names)\nprint(room_capacity)"
   },
   {
    "name": "括弧だけではタプルにならない（エラーを探す）",
    "code": "desk_label = ('受付')\nprint(type(desk_label))"
   },
   {
    "name": "要素が1つのタプル",
    "code": "desk_label = ('受付',)\nprint(type(desk_label))"
   }
  ]
 },
 "py8": {
  "label": "集合と入れ子",
  "items": [
   {
    "name": "集合では重複がまとまる",
    "code": "badge_numbers = {5, 8, 5, 11}\nbadge_numbers.add(8)\nprint(badge_numbers)\nprint(f'要素数は{len(badge_numbers)}個です')\nprint(f'合計は{sum(badge_numbers)}です')"
   },
   {
    "name": "コレクションを変換する",
    "code": "room_capacity = {'工作室': 16, '音楽室': 24, '調理室': 16}\nvolunteers = ['ミオ', 'リオ', 'ソラ']\nprint(tuple(volunteers))\nprint(list(room_capacity))\nprint(set(room_capacity.values()))"
   },
   {
    "name": "辞書の中に辞書を入れる",
    "code": "mio_harvest = {'トマト': 18, 'きゅうり': 12, 'なす': 9}\nrio_harvest = {'トマト': 15, 'きゅうり': 20, 'なす': 7}\ngarden_records = {\n    'ミオ': mio_harvest,\n    'リオ': rio_harvest\n}\nprint(garden_records)\nprint(garden_records['リオ']['きゅうり'])"
   },
   {
    "name": "辞書の中に集合を入れる",
    "code": "club_interests = {\n    'ミオ': {'陶芸', '写真', '散歩'},\n    'リオ': {'写真', '料理', '陶芸', '陶芸'}\n}\nprint(club_interests)\nprint(club_interests['ミオ'])\nprint(club_interests['リオ'])"
   },
   {
    "name": "二次元リストを参照する",
    "code": "morning_counts = [2, 4, 6]\nevening_counts = [3, 5, 7]\ndaily_grid = [morning_counts, evening_counts]\nprint(daily_grid)\nprint(daily_grid[0])\nprint(daily_grid[1][2])"
   },
   {
    "name": "共通する趣味を求める",
    "code": "club_interests = {\n    'ミオ': {'陶芸', '写真', '散歩'},\n    'リオ': {'写真', '料理', '陶芸', '陶芸'}\n}\nshared_interests = club_interests['ミオ'] & club_interests['リオ']\nprint(shared_interests)"
   },
   {
    "name": "集合の演算",
    "code": "first_group = {2, 5, 8, 11}\nsecond_group = {5, 8, 14}\nprint(first_group | second_group)\nprint(first_group & second_group)\nprint(first_group - second_group)\nprint(first_group ^ second_group)"
   }
  ]
 },
 "py9": {
  "label": "条件分岐",
  "items": [
   {
    "name": "入力を受けて対話する",
    "code": "visitor_name = input('お名前を教えてください：')\nprint(f'{visitor_name}さん、図書室へようこそ')\nfavorite_season = input('好きな季節を教えてください：')\nprint(f'{favorite_season}の展示コーナーもありますよ')"
   },
   {
    "name": "ifとelseで返事を変える",
    "code": "visitor_name = input('お名前を教えてください：')\nprint(f'{visitor_name}さん、こんにちは')\nfavorite_drink = input('好きな飲み物を教えてください：')\nif favorite_drink == '麦茶':\n    print('夏の休憩にぴったりですね')\nelse:\n    print(f'{favorite_drink}も人気がありますよ')"
   },
   {
    "name": "字下げの位置に注意（エラーを探す）",
    "code": "exam_score = int(input('検定の得点を入れてください：'))\nif exam_score >= 70:\n    print('基準を満たしました')\n    print('修了証を受け取ってください')\nelse:\n    print('今回は基準に届きませんでした')\nprint('次回の案内を確認してください')"
   },
   {
    "name": "inで部分一致を調べる",
    "code": "visitor_name = input('お名前を教えてください：')\nprint(f'{visitor_name}さん、こんにちは')\nfavorite_drink = input('好きな飲み物を教えてください：')\nif '茶' in favorite_drink:\n    print('お茶の種類が豊富な店を紹介できます')\nelse:\n    print(f'{favorite_drink}も人気がありますよ')"
   },
   {
    "name": "リストに値があるか調べる",
    "code": "point_list = [18, 25, 12, 21]\nif 25 in point_list:\n    print('最高得点の回がありましたね')\nelse:\n    print('次回は25点を目指しましょう')"
   },
   {
    "name": "辞書にキーがなければ追加する",
    "code": "fruit_stock = {'りんご': 14, 'みかん': 9, '梨': 6}\nnew_fruit = input('追加したい果物の名前を入れてください：')\nif new_fruit in fruit_stock:\n    print('その果物は登録済みです')\nelse:\n    stock_count = int(input('在庫数を入れてください：'))\n    fruit_stock[new_fruit] = stock_count\nprint(fruit_stock)"
   },
   {
    "name": "比較の結果を表示する",
    "code": "quiz_score = int(input('小テストの得点を入れてください：'))\nprint(quiz_score >= 70)"
   },
   {
    "name": "名前と内容で条件分岐する",
    "code": "visitor_name = input('お名前を教えてください：')\nprint(f'{visitor_name}さん、こんにちは')\nif visitor_name == 'ミオ':\n    print('陶芸の作品が展示されていますよ')\nfavorite_snack = input('好きなおやつを教えてください：')\nif 'あん' in favorite_snack:\n    print('和菓子コーナーがおすすめです')\nelse:\n    print(f'{favorite_snack}もおいしいですね')"
   },
   {
    "name": "elifで範囲を判定する",
    "code": "exam_score = int(input('検定の得点を入れてください：'))\nif exam_score < 0 or exam_score > 100:\n    print('得点の範囲を確認してください')\n    print('もう一度入力してください')\nelif exam_score >= 70:\n    print('基準を満たしました')\n    print('修了証を受け取ってください')\nelse:\n    print('今回は基準に届きませんでした')\n    print('次回の案内を確認してください')"
   },
   {
    "name": "入れ子の条件で夕食を選ぶ",
    "code": "print('質問には y か n で答えてください')\nhas_budget = input('外食の予算はありますか：')\nif has_budget == 'y':\n    is_hungry = input('しっかり食べたい気分ですか：')\n    likes_spicy = input('辛い料理が好きですか：')\n    if is_hungry == 'y' and likes_spicy == 'y':\n        print('香辛料の効いた煮込み料理の店はいかがですか')\n    elif is_hungry == 'y':\n        print('定食屋はいかがですか')\n    elif likes_spicy == 'y':\n        print('担々麺の店はいかがですか')\n    else:\n        print('そば屋はいかがですか')\n    wants_dessert = input('デザートも食べますか：')\n    if wants_dessert == 'y':\n        print('近くのプリン専門店もおすすめです')\nelse:\n    print('家でゆっくり食べましょう')"
   }
  ]
 },
 "py10": {
  "label": "繰り返し",
  "items": [
   {
    "name": "同じ処理を手で繰り返す",
    "code": "print('夜空を見上げましょう')\nstar_count = 0\nstar_count += 1\nprint(f'流れ星を{star_count}個見つけました')\nstar_count += 1\nprint(f'流れ星を{star_count}個見つけました')\nstar_count += 1\nprint(f'流れ星を{star_count}個見つけました')\nprint('今夜の観察はここまでです')"
   },
   {
    "name": "whileで数える",
    "code": "wave_count = 0\nwhile wave_count < 4:\n    wave_count += 1\n    print(f'波が{wave_count}回寄せました')\nprint('海岸の観察を終えます')"
   },
   {
    "name": "カウンタの更新忘れ（エラーを探す）",
    "code": "star_count = 0\nwhile star_count < 4:\n    print(f'流れ星を{star_count}個見つけました')\nprint('今夜の観察はここまでです')"
   },
   {
    "name": "フラグと入力で繰り返す",
    "code": "is_reading = True\npage_count = 0\nwhile is_reading == True:\n    page_count += 1\n    print(f'{page_count}ページ目を読みました')\n    answer = input('今日はここで閉じますか（y/n）：')\n    if answer == 'y':\n        is_reading = False\nprint('しおりを挟みました')"
   },
   {
    "name": "whileで入力を集める",
    "code": "finished_count = 0\nparticipant_total = int(input('参加者の人数を入れてください：'))\nrecord_times = []\nwhile finished_count < participant_total:\n    finished_count += 1\n    record_time = int(input(f'{finished_count}人目の記録（秒）を入れてください：'))\n    record_times.append(record_time)\nprint(record_times)\nif participant_total > 0:\n    print(f'平均記録は{sum(record_times) / participant_total}秒です')"
   },
   {
    "name": "whileでリストを判定する",
    "code": "temperatures = [24, 29, 21, 27]\nindex = 0\nwhile index < len(temperatures):\n    if temperatures[index] >= 25:\n        print('暑い日です')\n    else:\n        print('過ごしやすい日です')\n    index += 1"
   },
   {
    "name": "forでリストを判定する",
    "code": "humidity_values = [48, 63, 55, 71]\nfor humidity in humidity_values:\n    if humidity >= 60:\n        print('湿気が多めです')\n    else:\n        print('比較的さらっとしています')"
   },
   {
    "name": "rangeで繰り返す",
    "code": "for repeat_number in range(4):\n    print('朝の体操を始めましょう')"
   },
   {
    "name": "条件に合う値を集める",
    "code": "shoe_sizes = [23.5, 26.0, 22.5, 24.0, 27.5, 23.0, 25.5, 24.5]\nwanted_count = 3\nselected_sizes = []\nfor shoe_size in shoe_sizes:\n    if 23 <= shoe_size < 25:\n        if len(selected_sizes) < wanted_count:\n            selected_sizes.append(shoe_size)\nprint(selected_sizes)"
   },
   {
    "name": "breakで抽出を終える",
    "code": "shoe_sizes = [23.5, 26.0, 22.5, 24.0, 27.5, 23.0, 25.5, 24.5]\nwanted_count = 3\nselected_sizes = []\nfor shoe_size in shoe_sizes:\n    if 23 <= shoe_size < 25:\n        selected_sizes.append(shoe_size)\n        if len(selected_sizes) == wanted_count:\n            break\nprint(selected_sizes)"
   },
   {
    "name": "continueで不要な値を飛ばす",
    "code": "temperature_records = [19, 26, '未測定', 23, 31, 24, 17, '欠測', 25]\nselected_temperatures = []\nfor record in temperature_records:\n    if not isinstance(record, int):\n        continue\n    if record < 20 or record >= 30:\n        continue\n    selected_temperatures.append(record)\nprint(selected_temperatures)"
   },
   {
    "name": "whileで5回数える",
    "code": "count = 0\nwhile count < 5:\n    count += 1\nprint(\"最後の数:\", count)"
   },
   {
    "name": "条件の境界を確認する",
    "code": "count = 1\nsteps = 0\nwhile count <= 5:\n    count += 1\n    steps += 1\nprint(\"繰り返した回数:\", steps)\nprint(\"最後の数:\", count)"
   },
   {
    "name": "リストの長さまで数える",
    "code": "values = [14, 27, 9, 42, 31]\nindex = 0\nwhile index < len(values):\n    index += 1\nprint(\"要素の数:\", index)"
   },
   {
    "name": "rangeで順に表示する",
    "code": "for number in range(6):\n    print(number)"
   },
   {
    "name": "リストを直接繰り返す",
    "code": "for value in [14, 27, 9, 42, 31]:\n    print(value)"
   },
   {
    "name": "変数に入れたリストを繰り返す",
    "code": "values = [14, 27, 9, 42, 31]\nfor value in values:\n    print(value)"
   },
   {
    "name": "breakで途中で終える",
    "code": "for value in [14, 27, 9, 42, 31]:\n    if value >= 40:\n        break\n    print(value)"
   },
   {
    "name": "continueで一つ飛ばす",
    "code": "for value in [14, 27, 9, 42, 31]:\n    if value >= 40:\n        continue\n    print(value)"
   },
   {
    "name": "答えに応じて繰り返す",
    "code": "answers = [\"y\", \"y\", \"n\"]\ncups = 1\nprint(\"お茶をどうぞ\")\nfor answer in answers:\n    print(cups, \"杯目を飲みました\")\n    if answer == \"y\":\n        cups += 1\n    else:\n        break\nprint(\"ごちそうさまでした\")"
   },
   {
    "name": "カウントダウンを表示する",
    "code": "for number in range(8, 0, -1):\n    print(number, end=\"、\")\nprint(\"出発!\")"
   },
   {
    "name": "二重ループで掛け算表",
    "code": "for row in range(1, 10):\n    for col in range(1, 10):\n        print(f\"{row}×{col}={row * col}\")"
   },
   {
    "name": "偶数の段を飛ばす",
    "code": "for row in range(1, 10):\n    if row % 2 == 0:\n        continue\n    for col in range(1, 10):\n        print(f\"{row}×{col}={row * col}\")"
   },
   {
    "name": "大きい積の手前で止める",
    "code": "for row in range(1, 10):\n    if row % 2 == 0:\n        continue\n    for col in range(1, 10):\n        if row * col > 45:\n            break\n        print(f\"{row}×{col}={row * col}\")"
   },
   {
    "name": "測定値をリストへ集める",
    "code": "sample_inputs = [18.5, 19.0, 20.4, 21.1, 20.8, 22.0, 21.6, 20.9, 19.7, 18.9]\ntemperatures = []\nfor value in sample_inputs:\n    temperatures.append(value)\nprint(temperatures)"
   },
   {
    "name": "時刻と測定値を並べる",
    "code": "temperatures = [18.5, 19.0, 20.4, 21.1, 20.8, 22.0, 21.6, 20.9, 19.7, 18.9]\nfor index in range(len(temperatures)):\n    print(f\"{index + 7}時 {temperatures[index]}度\")"
   },
   {
    "name": "欠けた値を印に置き換える",
    "code": "temperatures = [18.5, 19.0, 20.4, 21.1, 20.8, 22.0, 21.6, 20.9, 19.7, 18.9]\ncleaned = []\nfor index in range(len(temperatures)):\n    if index == 4:\n        cleaned.append(\"欠測\")\n    else:\n        cleaned.append(temperatures[index])\nprint(temperatures)\nprint(cleaned)"
   },
   {
    "name": "数値だけを平均する",
    "code": "cleaned = [18.5, 19.0, 20.4, 21.1, \"欠測\", 22.0, 21.6, 20.9, 19.7, 18.9]\ntotal = 0\nvalid = 0\nfor value in cleaned:\n    if isinstance(value, float):\n        total += value\n        valid += 1\nprint(\"平均:\", round(total / valid, 2))"
   },
   {
    "name": "前の二つを足して数列を作る",
    "code": "sequence = [2, 3]\nnext_value = sum(sequence)\nwhile next_value <= 800:\n    sequence.append(next_value)\n    next_value = sequence[-1] + sequence[-2]\nprint(sequence)"
   },
   {
    "name": "隣り合う数の比を求める",
    "code": "sequence = [2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377, 610]\nratios = []\nfor index in range(len(sequence) - 1):\n    ratios.append(sequence[index + 1] / sequence[index])\nprint(ratios)"
   },
   {
    "name": "比を小数第3位まで切り捨てる",
    "code": "ratios = [1.5, 1.6666667, 1.6, 1.625, 1.6153846, 1.6190476]\nfor index in range(len(ratios)):\n    ratios[index] = int(ratios[index] * 1000) / 1000\nprint(ratios)"
   }
  ]
 },
 "py11": {
  "label": "入力と計算の応用",
  "items": [
   {
    "name": "身長と体重からBMIを求める",
    "code": "height_cm = int(input('身長をcmで入れてください：'))\nheight_m = height_cm / 100\nweight_kg = float(input('体重をkgで入れてください：'))\nbmi_value = weight_kg / height_m / height_m\nprint(f'BMIは{bmi_value:.1f}です')"
   },
   {
    "name": "同時入力と累乗でBMIを求める",
    "code": "height_m, weight_kg = int(input('身長をcmで入れてください：')) / 100, \\\n    float(input('体重をkgで入れてください：'))\nprint(f'BMIは{weight_kg / height_m ** 2:.1f}です')"
   }
  ]
 },
 "py12": {
  "label": "コレクションの応用",
  "items": [
   {
    "name": "5教科の合計と平均",
    "code": "subject_scores = []\nsubject_scores.append(int(input('音楽の得点を入れてください：')))\nsubject_scores.append(int(input('図工の得点を入れてください：')))\nsubject_scores.append(int(input('体育の得点を入れてください：')))\nsubject_scores.append(int(input('家庭科の得点を入れてください：')))\nsubject_scores.append(int(input('情報の得点を入れてください：')))\nprint(f'合計{sum(subject_scores)}点、平均{sum(subject_scores) / len(subject_scores)}点です')"
   },
   {
    "name": "集合で共通率を求める",
    "code": "mio_interests = {'陶芸', '写真', '散歩', '園芸', '読書'}\nrio_interests = {'写真', '料理', '園芸', '音楽', '旅行'}\ninput('準備ができたらEnterキーを押してください')\nshared_interests = mio_interests & rio_interests\nall_interests = mio_interests | rio_interests\nshared_rate = len(shared_interests) / len(all_interests) * 100\nprint(f'共通する興味の割合は{shared_rate:.1f}％です')"
   }
  ]
 },
 "py13": {
  "label": "条件分岐の応用",
  "items": [
   {
    "name": "月の日数を判定する",
    "code": "month_number = int(input('調べたい月を数字で入れてください：'))\nif month_number in [1, 3, 5, 7, 8, 10, 12]:\n    print('31日ある月です')\nelse:\n    if month_number != 2:\n        print('30日ある月です')\n    else:\n        print('ほかの月より日数が少ない月です')\n    print('カレンダーで確認してみましょう')\nprint(f'選んだのは{month_number}月です')"
   },
   {
    "name": "andで2つの条件を調べる",
    "code": "is_ready = False\nticket_count = 17\nif is_ready == False and ticket_count < 20:\n    print('受付を開始できます')"
   },
   {
    "name": "偶数か奇数か判定する",
    "code": "target_number = int(input('判定したい整数を入れてください：'))\nif target_number % 2 == 0:\n    print('偶数です')\nelse:\n    print('奇数です')"
   },
   {
    "name": "挨拶で返事を分ける",
    "code": "greeting_text = input('挨拶を入力してください：')\nif greeting_text == 'おはよう':\n    print('今日も元気に始めましょう')\nelif greeting_text == '調子はどう':\n    print('順調です')\nelif greeting_text == 'またね':\n    print('気をつけて帰ってください')\nelse:\n    print('もう一度聞かせてください')"
   }
  ]
 },
 "py14": {
  "label": "関数",
  "items": [
   {
    "name": "関数を使わずに平均を求める",
    "code": "members = [\"ユキ\", \"ソラ\"]\nresults = {}\nsample_scores = {\"ユキ\": [72, 85, 90], \"ソラ\": [64, 78, 81]}\nfor member in members:\n    points = sample_scores[member]\n    results[member] = sum(points) / len(points)\nfor member in members:\n    print(member, \"の平均は\", round(results[member], 1), \"点です\")"
   },
   {
    "name": "処理を関数に分ける見取り図",
    "code": "def read_points(member):\n    data = {\"ミオ\": [88, 76, 92], \"レン\": [69, 84, 77]}\n    return data[member]\n\ndef mean_of(points):\n    return sum(points) / len(points)\n\ndef show_result(member, mean):\n    print(member, \"の平均は\", round(mean, 1), \"点です\")\n\nfor member in [\"ミオ\", \"レン\"]:\n    show_result(member, mean_of(read_points(member)))"
   },
   {
    "name": "引数のない関数を定義する",
    "code": "def greet_shop():\n    print(\"ようこそ、星空文具店へ\")\n\nprint(\"関数の定義が終わりました\")"
   },
   {
    "name": "定義した関数を呼び出す",
    "code": "def greet_shop():\n    print(\"ようこそ、星空文具店へ\")\n\ngreet_shop()\ngreet_shop()"
   },
   {
    "name": "関数の中の変数は外と別物",
    "code": "def announce():\n    label = \"受付中\"\n    print(\"店内の表示:\", label)\n\nlabel = \"準備中\"\nannounce()\nprint(\"外側の表示:\", label)"
   },
   {
    "name": "引数で名前を受け取る",
    "code": "def welcome(visitor):\n    print(\"こんにちは、\" + visitor + \"さん\")\n\nwelcome(\"アオイ\")\nwelcome(\"ハル\")"
   },
   {
    "name": "複数の引数を渡す",
    "code": "def show_card(title, pages, genre):\n    print(\"題名:\", title)\n    print(\"ページ数:\", pages)\n    print(\"ジャンル:\", genre)\n\nshow_card(\"月明かりの地図\", 248, \"冒険\")"
   },
   {
    "name": "平均を表示する関数",
    "code": "def show_mean(values):\n    result = sum(values) / len(values)\n    print(\"平均は\", round(result, 2), \"です\")\n\nshow_mean([12, 18, 21, 15])"
   },
   {
    "name": "入力の代わりに用意した値を使う",
    "code": "def collect_times(runner):\n    records = {\"カイ\": [13.2, 12.8, 13.5], \"ノア\": [14.1, 13.7, 13.9]}\n    print(runner, \"の記録を読み込みました\")\n    return records[runner]\n\ndef show_mean(values):\n    print(\"平均タイムは\", round(sum(values) / len(values), 2), \"秒です\")\n\nshow_mean(collect_times(\"カイ\"))"
   },
   {
    "name": "関数内の変数を外で使う（エラーを探す）",
    "code": "def prepare_box():\n    items = [\"鉛筆\", \"消しゴム\", \"定規\"]\n    print(\"箱を用意しました\")\n\nprepare_box()\nprint(items)"
   },
   {
    "name": "戻り値を受け取る",
    "code": "def add_tax(price, tax):\n    total = price + tax\n    return total\n\npayment = add_tax(1480, 118)\nprint(\"支払いは\", payment, \"円です\")"
   },
   {
    "name": "入力・計算・表示を分ける",
    "code": "def get_points(member):\n    table = {\"リオ\": [91, 83, 87], \"メイ\": [74, 89, 80]}\n    return table[member]\n\ndef mean_of(points):\n    return sum(points) / len(points)\n\ndef report(member, mean):\n    print(member, \"の平均は\", round(mean, 1), \"点です\")\n\nfor member in [\"リオ\", \"メイ\"]:\n    report(member, mean_of(get_points(member)))"
   },
   {
    "name": "二つの値をまとめて返す",
    "code": "def around_value(base, step):\n    return base + step, base - step\n\nhigher, lower = around_value(640, 25)\nprint(\"大きい方:\", higher)\nprint(\"小さい方:\", lower)"
   },
   {
    "name": "タプルで受け取る",
    "code": "def around_value(base, step):\n    return (base + step, base - step)\n\n(higher, lower) = around_value(512, 32)\nprint(higher, lower)"
   },
   {
    "name": "毎回すべての引数を渡す",
    "code": "def plan_day(morning, noon, evening):\n    print(\"朝:\", morning, \"/ 昼:\", noon, \"/ 夜:\", evening)\n\nplan_day(\"散歩\", \"読書\", \"映画\")\nplan_day(\"掃除\", \"買い物\", \"料理\")\nplan_day(\"勉強\", \"運動\", \"音楽\")"
   },
   {
    "name": "デフォルト引数を使う",
    "code": "def plan_day(morning, noon, evening=\"読書\"):\n    print(\"朝:\", morning, \"/ 昼:\", noon, \"/ 夜:\", evening)\n\nplan_day(\"散歩\", \"買い物\")\nplan_day(\"掃除\", \"運動\", \"映画\")\nplan_day(\"勉強\", \"料理\")"
   },
   {
    "name": "複数のデフォルト引数",
    "code": "def order_set(main, side=\"サラダ\", drink=\"麦茶\"):\n    print(main, side, drink)\n\norder_set(\"焼き魚\", \"味噌汁\", \"ほうじ茶\")\norder_set(\"鶏の照り焼き\")"
   },
   {
    "name": "キーワード引数で順番を変える",
    "code": "def order_set(main, side=\"サラダ\", drink=\"麦茶\"):\n    print(main, side, drink)\n\norder_set(main=\"野菜炒め\", drink=\"レモネード\")\norder_set(drink=\"ココア\", main=\"オムレツ\")\norder_set(\"パスタ\", drink=\"アイスティー\")"
   },
   {
    "name": "タプルを引数で渡す",
    "code": "def show_menu(main, side, dessert_items=()):\n    print(\"主菜:\", main)\n    print(\"副菜:\", side)\n    for item in dessert_items:\n        print(\"甘いもの:\", item)\n\nshow_menu(\"ハンバーグ\", \"温野菜\", (\"プリン\", \"果物\"))"
   },
   {
    "name": "可変長引数で受け取る",
    "code": "def show_menu(main, side, *dessert_items):\n    print(\"主菜:\", main)\n    print(\"副菜:\", side)\n    for item in dessert_items:\n        print(\"甘いもの:\", item)\n\nshow_menu(\"焼きそば\", \"紅しょうが\", \"ゼリー\", \"ヨーグルト\")"
   },
   {
    "name": "グローバル変数を関数で読む",
    "code": "shop_name = \"あかり書店\"\n\ndef show_shop():\n    print(\"お店の名前は\" + shop_name + \"です\")\n\nshow_shop()"
   },
   {
    "name": "同名のローカル変数は外を変えない",
    "code": "status = \"営業中\"\n\ndef mark_closed():\n    status = \"本日終了\"\n    print(\"関数の中:\", status)\n\nmark_closed()\nprint(\"関数の外:\", status)"
   },
   {
    "name": "globalで外の変数を書き換える",
    "code": "status = \"準備中\"\n\ndef open_shop():\n    global status\n    status = \"営業中\"\n\ndef show_status():\n    print(\"現在:\", status)\n\nopen_shop()\nshow_status()"
   }
  ]
 },
 "py15": {
  "label": "オブジェクトと参照",
  "items": [
   {
    "name": "文字列のformatとリストへの追加",
    "code": "template = \"三番目の担当は{}さんです\"\nstaff = [\"ユナ\", \"タク\"]\nstaff.append(\"サラ\")\nprint(template.format(staff[2]))"
   },
   {
    "name": "数値とリストのメソッド",
    "code": "number = 45\nprint(\"二進数で必要な桁数:\", number.bit_length())\ncolors = [\"赤\", \"青\"]\ncolors.append(\"緑\")\nprint(colors)"
   },
   {
    "name": "文字列を分けて整える",
    "code": "record = \"ミナ, ab \"\nname, group = record.split(\",\")\ngroup = group.strip().upper()\nprint(name.strip(), \"さんのグループは\", group, \"です\")"
   },
   {
    "name": "型ごとの初期値の作り方",
    "code": "count_a = 0\ncount_b = int()\ncount_c = int(17)\nitems_a = []\nitems_b = list()\nitems_c = list((\"春\", \"夏\"))\nprint(count_a, count_b, count_c)\nprint(items_a, items_b, items_c)"
   },
   {
    "name": "クラスとメソッド",
    "code": "class Explorer:\n    name = \"ルカ\"\n    stamina = 64\n\n    def rest(self, hours):\n        print(self.name, \"は\", hours, \"時間休みました\")\n        self.stamina += hours * 4\n\nhero = Explorer()\nhero.rest(3)\nprint(hero.name, \"の体力は\", hero.stamina, \"です\")"
   },
   {
    "name": "等しいことと同一であること",
    "code": "box_a = [24, 36, 48]\nbox_b = [24, 36, 48]\nprint(\"内容が等しい:\", box_a == box_b)\nprint(\"同じオブジェクト:\", box_a is box_b)\nprint(\"idが等しい:\", id(box_a) == id(box_b))"
   },
   {
    "name": "リストの代入は参照の共有",
    "code": "left = [15, 25, 35]\nright = [15, 25, 35]\nleft = right\nleft[0] = 99\nprint(\"left:\", left)\nprint(\"right:\", right)"
   },
   {
    "name": "リストを渡すと中身が変わる",
    "code": "def add_mark(words):\n    for i in range(len(words)):\n        words[i] = words[i] + \"★\"\n    return words\n\noriginal = [\"りんご\", \"みかん\", \"ぶどう\"]\nchanged = add_mark(original)\nprint(\"変更後:\", changed)\nprint(\"元の変数:\", original)"
   },
   {
    "name": "コピーを渡して元を守る",
    "code": "def add_mark(words):\n    for i in range(len(words)):\n        words[i] = words[i] + \"★\"\n    return words\n\noriginal = [\"りんご\", \"みかん\", \"ぶどう\"]\ncopied = []\nfor word in original:\n    copied.append(word)\nchanged = add_mark(copied)\nprint(\"変更後:\", changed)\nprint(\"元の変数:\", original)"
   },
   {
    "name": "文字列を渡しても元は変わらない",
    "code": "def add_mark(word):\n    word = word + \"★\"\n    return word\n\noriginal = \"さくら\"\nchanged = add_mark(original)\nprint(\"変更後:\", changed)\nprint(\"元の変数:\", original)"
   },
   {
    "name": "変更できる型とできない型のid",
    "code": "items = []\nbefore = id(items)\nitems.append(\"地図\")\nprint(\"リストのidは同じ:\", before == id(items))\n\nword = \"星\"\nbefore_word = id(word)\nword = word + \"空\"\nprint(\"文字列のidは同じ:\", before_word == id(word))\nprint(word)"
   }
  ]
 },
 "py16": {
  "label": "モジュールとライブラリ",
  "items": [
   {
    "name": "メモを追記する考え方",
    "code": "import io\n\nnotebook = io.StringIO(\"昨日のメモ\\n\")\nnotebook.seek(0, io.SEEK_END)\nnotebook.write(\"今日は図書館へ行った\\n\")\nprint(notebook.getvalue())"
   },
   {
    "name": "withで自動的に閉じる",
    "code": "import io\n\nwith io.StringIO() as notebook:\n    notebook.write(\"散歩の記録\\n\")\n    notebook.write(\"花壇の写真を撮った\\n\")\n    result = notebook.getvalue()\nprint(result)"
   },
   {
    "name": "mathモジュールを読み込む",
    "code": "import math\n\nvalue = math.sqrt(2)\nprint(\"2の平方根:\", value)\nprint(\"切り捨て:\", math.floor(value))\nprint(\"切り上げ:\", math.ceil(value))"
   },
   {
    "name": "モジュールに別名を付ける",
    "code": "import math as mt\n\nvalue = mt.sqrt(3)\nprint(\"3の平方根:\", value)\nprint(\"切り捨て:\", mt.floor(value))\nprint(\"切り上げ:\", mt.ceil(value))"
   },
   {
    "name": "必要な名前だけ取り込む",
    "code": "from math import sqrt, floor\n\nvalue = sqrt(5)\nprint(\"5の平方根:\", value)\nprint(\"切り捨て:\", floor(value))"
   },
   {
    "name": "同名の関数で上書きされる",
    "code": "from math import floor\n\ndef floor(message):\n    print(\"記録します:\", message)\n\nfloor(\"点検が終わりました\")"
   },
   {
    "name": "取り込む名前に別名を付ける",
    "code": "from math import sqrt as root, floor as round_down\n\nvalue = root(7)\nprint(value)\nprint(round_down(value))"
   },
   {
    "name": "ワイルドカードで取り込む",
    "code": "from math import *\n\nvalue = sqrt(11)\nprint(value)\nprint(floor(value), ceil(value))"
   },
   {
    "name": "パッケージをそのまま読み込む",
    "code": "import urllib.parse\n\nquery = urllib.parse.quote(\"星空 観察\")\nprint(query)"
   },
   {
    "name": "パッケージからモジュールを取り込む",
    "code": "from urllib import parse\n\nparts = parse.urlparse(\"https://example.invalid/search?q=moon\")\nprint(parts.netloc)\nprint(parts.path)\nprint(parts.query)"
   },
   {
    "name": "モジュールから関数を取り込む",
    "code": "from urllib.parse import parse_qs\n\nvalues = parse_qs(\"color=blue&size=large\")\nprint(values)"
   },
   {
    "name": "数値の変化を文字で描く",
    "code": "temperatures = [21.5, 22.0, 23.4, 22.8, 24.1, 23.6]\nfor index, temp in enumerate(temperatures, start=1):\n    bar = \"#\" * int((temp - 20) * 4)\n    print(index, \"日目\", temp, bar)"
   },
   {
    "name": "Web応答を受け取る流れの模型",
    "code": "def fake_get(address):\n    return {\"status\": 200, \"body\": \"お知らせ: 明日は晴れの予報です\", \"url\": address}\n\nresponse = fake_get(\"https://example.invalid/news\")\nprint(\"状態:\", response[\"status\"])\nprint(response[\"body\"])"
   },
   {
    "name": "HTTP通信の手順の模型",
    "code": "class FakeConnection:\n    def __init__(self, host):\n        self.host = host\n        self.path = \"\"\n    def request(self, method, path):\n        self.path = path\n        print(method, self.host + path)\n    def read(self):\n        return \"見本のページ本文です\"\n    def close(self):\n        print(\"接続を閉じました\")\n\nconn = FakeConnection(\"example.invalid\")\nconn.request(\"GET\", \"/guide\")\nprint(conn.read())\nconn.close()"
   }
  ]
 },
 "py17": {
  "label": "外部サービスとデータ処理",
  "items": [
   {
    "name": "ページ本文から語を探す模型",
    "code": "page_text = \"新しい案内です。安全点検の予定と、休館日のお知らせがあります。\"\nkeywords = [\"安全点検\", \"故障\"]\nfound = [word for word in keywords if word in page_text]\nif found:\n    print(\"見つかった語:\", found)\nelse:\n    print(\"対象の語はありませんでした\")"
   },
   {
    "name": "メモリ上のデータベースを使う",
    "code": "import sqlite3\n\nwith sqlite3.connect(\":memory:\") as conn:\n    conn.execute(\"CREATE TABLE members (id INTEGER, name TEXT)\")\n    conn.executemany(\"INSERT INTO members VALUES (?, ?)\", [(1, \"ユキ\"), (2, \"ソラ\")])\n    for row in conn.execute(\"SELECT id, name FROM members ORDER BY id\"):\n        print(row[0], row[1])"
   },
   {
    "name": "画面部品の状態を模型で試す",
    "code": "class ButtonModel:\n    def __init__(self, label):\n        self.label = label\n        self.clicked = 0\n    def click(self):\n        self.clicked += 1\n        print(self.label, \"が押されました:\", self.clicked, \"回目\")\n\nbutton = ButtonModel(\"あいさつ\")\nbutton.click()\nbutton.click()"
   },
   {
    "name": "Webページを返す関数の模型",
    "code": "def home_page():\n    fixed_time = \"2030年4月5日 9時30分\"\n    html = \"<!DOCTYPE html><html><body>\"\n    html += \"<h1>見本ページ</h1><p>\" + fixed_time + \"</p>\"\n    html += \"</body></html>\"\n    return html\n\nprint(home_page())"
   },
   {
    "name": "センサー値を読む流れの模型",
    "code": "readings = [\n    {\"temperature\": 23.4, \"humidity\": 48},\n    {\"temperature\": 23.8, \"humidity\": 47},\n    {\"temperature\": 24.1, \"humidity\": 46},\n]\nfor data in readings:\n    print(\"温度:\", data[\"temperature\"], \"湿度:\", data[\"humidity\"])"
   },
   {
    "name": "対話APIへ送る形の模型",
    "code": "def fake_chat(messages):\n    question = messages[-1][\"content\"]\n    return \"受け取りました: \" + question\n\nmessages = [{\"role\": \"user\", \"content\": \"短い物語の題名を考えて\"}]\nanswer = fake_chat(messages)\nprint(answer)"
   },
   {
    "name": "表データを集計する",
    "code": "records = [\n    {\"month\": 1, \"visitors\": 120},\n    {\"month\": 1, \"visitors\": 150},\n    {\"month\": 2, \"visitors\": 180},\n    {\"month\": 2, \"visitors\": 210},\n]\ntotals = {}\ncounts = {}\nfor row in records:\n    month = row[\"month\"]\n    totals[month] = totals.get(month, 0) + row[\"visitors\"]\n    counts[month] = counts.get(month, 0) + 1\nfor month in sorted(totals):\n    print(month, \"月の平均:\", totals[month] / counts[month])"
   }
  ]
 },
 "py18": {
  "label": "関数の練習",
  "items": [
   {
    "name": "小さな関数を組み合わせる",
    "code": "def take_train():\n    print(\"電車に乗ります\")\n\ndef hurry():\n    print(\"急いで歩きます\")\n\ndef stroll():\n    print(\"ゆっくり歩きます\")\n\nprint(\"出かけます\")\nstroll()\ntake_train()\nhurry()\nhurry()\nprint(\"帰ってきました\")"
   },
   {
    "name": "最大・最小・平均を返す関数",
    "code": "def analyze_points(math_score, language_score, science_score, society_score, english_score=None, *others):\n    points = [math_score, language_score, science_score, society_score]\n    if english_score is not None:\n        points.append(english_score)\n    points.extend(others)\n    return [max(points), min(points), sum(points) / len(points)]\n\nprint(analyze_points(82, 76, 91, 68, 88, 73))"
   },
   {
    "name": "割り勘を100円単位で計算する",
    "code": "total_amount = 12750\nmember_count = 6\nshare = total_amount / member_count\nrounded_share = int(share // 100 * 100)\nif share > rounded_share:\n    rounded_share += 100\norganizer_share = total_amount - rounded_share * (member_count - 1)\nprint(\"一人あたり:\", rounded_share, \"円\")\nprint(\"幹事:\", organizer_share, \"円\")"
   },
   {
    "name": "うるう年を判定する関数",
    "code": "def is_leap(year):\n    return year % 400 == 0 or (year % 4 == 0 and year % 100 != 0)\n\nfor year in [2028, 2030, 2100, 2400]:\n    print(year, \"年はうるう年:\", is_leap(year))"
   },
   {
    "name": "割り勘を関数に分ける",
    "code": "def calculate_shares(total_amount, member_count=2):\n    share = total_amount / member_count\n    rounded_share = int(share // 100 * 100)\n    if share > rounded_share:\n        rounded_share += 100\n    organizer_share = total_amount - rounded_share * (member_count - 1)\n    return [rounded_share, organizer_share]\n\ndef show_shares(share, organizer_share, member_count=2):\n    print(\"一人あたり:\", share, \"円（\", member_count, \"人）\")\n    print(\"幹事:\", organizer_share, \"円\")\n\nshare, organizer_share = calculate_shares(9840, 5)\nshow_shares(share, organizer_share, 5)"
   }
  ]
 },
 "py19": {
  "label": "オブジェクトと参照の練習",
  "items": [
   {
    "name": "クラスからグローバル変数を読む",
    "code": "language = \"Python\"\nnumbers = [2, 4, 6]\n\nclass Greeter:\n    def hello(self):\n        print(\"Hello, \" + language)\n\ngreeter = Greeter()\ngreeter.hello()\nprint(numbers)"
   },
   {
    "name": "等しいリストと同一のリスト",
    "code": "first = [\"MNO\"]\nsecond = [\"MNO\"]\nprint(\"内容が等しい:\", first[0] == second[0])\nprint(\"同じリスト:\", first is second)\nsecond = first\nsecond[0] = \"PQR\"\nprint(\"firstの中身:\", first[0])"
   },
   {
    "name": "辞書を関数で書き換える",
    "code": "def celebrate(member):\n    print(\"ようこそ、\" + member[\"name\"] + \"さん\")\n    member[\"age\"] += 1\n    print(\"来年は\", member[\"age\"], \"歳ですね\")\n\nmember = {\"name\": \"アキ\", \"age\": 27}\ncelebrate(member)\nprint(member[\"name\"], \"さんの年齢データ:\", member[\"age\"])"
   }
  ]
 },
 "py20": {
  "label": "モジュールとファイルの練習",
  "items": [
   {
    "name": "読み込み中に閉じてしまう（エラーを探す）",
    "code": "import io\n\nsource = io.StringIO(\"一行目\\n二行目\\n三行目\\n\")\nfor line in source:\n    print(line.strip())\n    source.close()"
   },
   {
    "name": "三つの数から最大値を選ぶ",
    "code": "sample_values = [42, 87, 65]\nnumbers = []\nfor value in sample_values:\n    numbers.append(value)\nprint(\"最大値:\", max(numbers))"
   },
   {
    "name": "roundで桁数を変える",
    "code": "value = 2.7182818\nprint(round(value))\nfor digits in range(1, 5):\n    print(round(value, digits))"
   },
   {
    "name": "テキストを写し取る模型",
    "code": "import io\n\nsource = io.StringIO(\"春の記録\\n夏の記録\\n秋の記録\\n\")\ndestination = io.StringIO()\nfor line in source:\n    destination.write(line)\nprint(destination.getvalue())"
   },
   {
    "name": "三桁の数を当てるゲーム",
    "code": "from random import Random\n\nrng = Random(12)\nsecret = [rng.randint(0, 9) for _ in range(3)]\nguesses = [[1, 2, 3], [4, 5, 6], secret[:]]\nfor guess in guesses:\n    hits = 0\n    blows = 0\n    for index in range(3):\n        if guess[index] == secret[index]:\n            hits += 1\n        elif guess[index] in secret:\n            blows += 1\n    print(guess, \"ヒット\", hits, \"ボール\", blows)\n    if hits == 3:\n        print(\"正解です\")\n        break"
   }
  ]
 },
 "py21": {
  "label": "例外処理",
  "items": [
   {
    "name": "未定義の変数を使う（エラーを探す）",
    "code": "def multiply_by_rate(value):\n    result = value * rate\n    print(result)\n\ndef prepare_total(left, right):\n    total = left + right\n    multiply_by_rate(total)\n\nprepare_total(14, 26)"
   },
   {
    "name": "0で割ってしまう（エラーを探す）",
    "code": "total_fee = 3600\nmember_count = 0\nprint(\"一人あたり\", total_fee / member_count, \"円です\")\nprint(\"終わります\")"
   },
   {
    "name": "ValueErrorを捕まえる",
    "code": "fee_text = \"三千円\"\nmember_count = 4\ntry:\n    total_fee = int(fee_text)\n    print(\"一人あたり\", total_fee / member_count, \"円です\")\nexcept ValueError:\n    print(\"料金は整数で入力してください\")\nprint(\"終わります\")"
   },
   {
    "name": "二種類の例外を分けて捕まえる",
    "code": "fee_text = \"4800\"\nmember_count = 0\ntry:\n    total_fee = int(fee_text)\n    print(\"一人あたり\", total_fee / member_count, \"円です\")\nexcept ValueError:\n    print(\"料金は整数で入力してください\")\nexcept ZeroDivisionError:\n    print(\"人数に0は使えません\")\nprint(\"終わります\")"
   },
   {
    "name": "例外をまとめて捕まえる",
    "code": "fee_text = \"不明\"\nmember_count = 3\ntry:\n    total_fee = int(fee_text)\n    print(\"一人あたり\", total_fee / member_count, \"円です\")\nexcept Exception:\n    print(\"料金と人数を確認してください\")\nprint(\"終わります\")"
   }
  ]
 },
 "py22": {
  "label": "プログラムの組み立て",
  "items": [
   {
    "name": "関数から別の関数を呼ぶ",
    "code": "def start_tour():\n    print(\"案内を始めます\")\n    show_map()\n    show_schedule()\n\ndef show_map():\n    print(\"地図を表示します\")\n\ndef show_schedule():\n    print(\"予定を表示します\")\n\nstart_tour()"
   },
   {
    "name": "main関数を中心に組み立てる",
    "code": "def main():\n    print(\"*** 星空探検隊 ***\")\n    print(\"準備ができました\")\n\nif __name__ == \"__main__\":\n    main()"
   },
   {
    "name": "関数の中身が空になっている（エラーを探す）",
    "code": "def explore_cave():\n\ndef enter_forest():\n    explore_cave()\n\ndef main():\n    enter_forest()\n\nmain()"
   },
   {
    "name": "辞書でキャラクターを表す",
    "code": "sprite = {\n    \"name\": \"しずく精霊\",\n    \"hp\": 86,\n    \"max_hp\": 120,\n    \"element\": \"水\",\n    \"attack\": 14,\n    \"defense\": 6,\n}\nprint(sprite[\"name\"], \"HP\", sprite[\"hp\"], \"/\", sprite[\"max_hp\"])"
   },
   {
    "name": "辞書に属性アクセスする（エラーを探す）",
    "code": "def show_name(character):\n    print(character.name)\n\nsprite = {\"name\": \"しずく精霊\", \"element\": \"水\"}\nshow_name(sprite)"
   },
   {
    "name": "属性と記号の対応表",
    "code": "ELEMENT_MARKS = {\n    \"火\": \"*\",\n    \"水\": \"~\",\n    \"風\": \"@\",\n    \"土\": \"#\",\n    \"光\": \"+\",\n    \"無\": \" \",\n}\nfor element, mark in ELEMENT_MARKS.items():\n    print(element, mark)"
   },
   {
    "name": "未定義の記号を使う（エラーを探す）",
    "code": "ELEMENT_MARKS = {\"火\": \"*\", \"水\": \"~\", \"風\": \"@\"}\n\ndef show_name(character):\n    print(f\"{mark}{character['name']}{mark}\")\n\nsprite = {\"name\": \"しずく精霊\", \"element\": \"水\"}\nshow_name(sprite)"
   },
   {
    "name": "未定義の色と記号を使う（エラーを探す）",
    "code": "ELEMENT_MARKS = {\"火\": \"*\", \"水\": \"~\", \"風\": \"@\"}\nELEMENT_COLORS = {\"火\": 31, \"水\": 34, \"風\": 32}\n\ndef show_name(character):\n    print(f\"\\033[{color}m{mark}{character['name']}{mark}\\033[0m\")\n\nsprite = {\"name\": \"しずく精霊\", \"element\": \"水\"}\nshow_name(sprite)"
   },
   {
    "name": "仲間の情報を辞書にまとめる",
    "code": "def organize_team(leader_name, companions):\n    total_hp = sum(member[\"hp\"] for member in companions)\n    average_defense = sum(member[\"defense\"] for member in companions) / len(companions)\n    return {\n        \"leader\": leader_name,\n        \"members\": companions,\n        \"total_hp\": total_hp,\n        \"average_defense\": average_defense,\n    }\n\nteam = organize_team(\"ユキ\", [\n    {\"name\": \"しずく精霊\", \"hp\": 86, \"defense\": 6},\n    {\"name\": \"こだま鳥\", \"hp\": 64, \"defense\": 4},\n])\nprint(team[\"leader\"], team[\"total_hp\"], team[\"average_defense\"])"
   },
   {
    "name": "乱数の範囲を指定する",
    "code": "import random\n\nrng = random.Random(2026)\nprint(round(rng.uniform(-5, 5), 3))"
   }
  ]
 }
};
(function () {
  var select = document.getElementById('pySampleSelect');
  var search = document.getElementById('pySampleSearch');
  var list = document.getElementById('pySampleList');
  var count = document.getElementById('pySampleCount');
  if (!select || !list) return;
  Object.keys(window.GENGO_PY_SAMPLES).forEach(function (key) {
    var group = window.GENGO_PY_SAMPLES[key];
    var option = document.createElement('option');
    option.value = key;
    option.textContent = group.label + '（' + group.items.length + '）';
    select.appendChild(option);
  });
  function render() {
    var word = search ? search.value.trim() : '';
    var items = [];
    if (word) {
      Object.keys(window.GENGO_PY_SAMPLES).forEach(function (key) {
        window.GENGO_PY_SAMPLES[key].items.forEach(function (item) {
          if (item.name.indexOf(word) !== -1) items.push(item);
        });
      });
    } else {
      items = window.GENGO_PY_SAMPLES[select.value].items;
    }
    list.innerHTML = '';
    if (count) count.textContent = items.length + '件';
    items.forEach(function (item) {
      var button = document.createElement('button');
      button.type = 'button';
      button.className = 'btn-sub';
      button.textContent = item.name;
      button.addEventListener('click', function () {
        if (typeof addTab === 'function') addTab(item.name, item.code);
        if (typeof runFullCheck === 'function') runFullCheck();
        var editor = document.getElementById('editor');
        if (editor) editor.focus();
      });
      list.appendChild(button);
    });
  }
  select.addEventListener('change', function () {
    if (search) search.value = '';
    render();
  });
  if (search) search.addEventListener('input', render);
  render();
})();

<?php
namespace App\Controllers;
use App\Models\Item;
use App\Models\ItemPhoto;
use App\Utils\Response;
class ItemController {
    public function index() {
        $filters = [
            'q' => $_GET['q'] ?? null,
            'faculty_id' => $_GET['faculty_id'] ?? null,
            'category' => $_GET['category'] ?? null,
            'status' => $_GET['status'] ?? null,
            'reporter_id' => $_GET['reporter_id'] ?? null,
            'date_from' => $_GET['date_from'] ?? null,
            'date_to' => $_GET['date_to'] ?? null
        ];
        Response::json(Item::query($filters));
    }
    public function show($id) {
        $item = Item::find($id);
        if (!$item) Response::json(['error' => 'Not found'], 404);
        $photos = ItemPhoto::forItem($id);
        $item['photos'] = $photos;
        Response::json($item);
    }
    public function map() {
        $filters = [
            'faculty_id' => $_GET['faculty_id'] ?? null,
            'category' => $_GET['category'] ?? null,
            'status' => $_GET['status'] ?? null
        ];
        $items = Item::query($filters);
        $markers = array_map(function ($it) {
            return [
                'id' => $it['id'],
                'title' => $it['title'],
                'status' => $it['status'],
                'category' => $it['category'],
                'faculty_id' => $it['faculty_id'],
                'latitude' => floatval($it['latitude']),
                'longitude' => floatval($it['longitude'])
            ];
        }, $items);
        Response::json($markers);
    }
    public function store() {
        $required = ['title', 'category', 'faculty_id', 'latitude', 'longitude'];
        foreach ($required as $f) { if (empty($_POST[$f])) Response::json(['error' => 'Invalid'], 422); }
        $data = [
            'title' => $_POST['title'],
            'description' => $_POST['description'] ?? '',
            'category' => $_POST['category'],
            'faculty_id' => intval($_POST['faculty_id']),
            'status' => $_POST['status'] ?? 'lost',
            'last_seen_at' => $_POST['last_seen_at'] ?? null,
            'latitude' => $_POST['latitude'],
            'longitude' => $_POST['longitude'],
            'reporter_id' => isset($_POST['reporter_id']) ? $_POST['reporter_id'] : null
        ];
        $item_id = Item::create($data);
        if (!empty($_FILES['photos'])) {
            $uploadDir = __DIR__ . '/../../public/uploads';
            if (!is_dir($uploadDir)) mkdir($uploadDir, 0777, true);
            foreach ($_FILES['photos']['tmp_name'] as $i => $tmp) {
                if (!$tmp) continue;
                $name = uniqid() . '_' . preg_replace('/[^a-zA-Z0-9\.\-_]/', '', $_FILES['photos']['name'][$i]);
                $dest = $uploadDir . '/' . $name;
                $type = $_FILES['photos']['type'][$i];
                $size = $_FILES['photos']['size'][$i];
                if (!preg_match('/image\//', $type)) continue;
                if ($size > 5 * 1024 * 1024) continue;
                move_uploaded_file($tmp, $dest);
                $url = 'uploads/' . $name;
                ItemPhoto::add($item_id, $url);
            }
        }
        Response::json(['id' => $item_id], 201);
    }
}
